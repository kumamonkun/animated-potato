from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database import get_db
from models import User, WeeklyReport, WeeklyReportItem
from routers.reports import get_current_user
import calendar
from datetime import date
from io import BytesIO
from collections import defaultdict

router = APIRouter()

def get_reportlab():
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
        return True
    except ImportError:
        return False

@router.get("/monthly/{year}/{month}")
def export_monthly_pdf(
    year: int, month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin", "hod"]:
        raise HTTPException(status_code=403, detail="Access denied")

    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.enums import TA_CENTER, TA_LEFT

    # Fetch data
    first_day = date(year, month, 1)
    last_day = date(year, month, calendar.monthrange(year, month)[1])
    month_name = f"{calendar.month_name[month]} {year}"

    reports = db.query(WeeklyReport).filter(
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end <= last_day,
        WeeklyReport.status == "approved"
    ).all()

    all_staff = db.query(User).filter(User.role == "staff", User.status == "active").all()

    # Build PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=1.5*cm, bottomMargin=1.5*cm, leftMargin=2*cm, rightMargin=2*cm)

    # Colors
    DARK_BLUE = colors.HexColor('#1e3a5f')
    MID_BLUE = colors.HexColor('#2d6a9f')
    LIGHT_BLUE = colors.HexColor('#eff6ff')
    GREEN = colors.HexColor('#16a34a')
    LIGHT_GREEN = colors.HexColor('#dcfce7')
    GRAY = colors.HexColor('#64748b')
    LIGHT_GRAY = colors.HexColor('#f8fafc')
    WHITE = colors.white

    styles = getSampleStyleSheet()
    style_title = ParagraphStyle('title', fontSize=22, fontName='Helvetica-Bold', textColor=WHITE, alignment=TA_CENTER, spaceAfter=4)
    style_subtitle = ParagraphStyle('subtitle', fontSize=11, fontName='Helvetica', textColor=colors.HexColor('#bfdbfe'), alignment=TA_CENTER)
    style_h2 = ParagraphStyle('h2', fontSize=13, fontName='Helvetica-Bold', textColor=DARK_BLUE, spaceBefore=12, spaceAfter=6)
    style_h3 = ParagraphStyle('h3', fontSize=11, fontName='Helvetica-Bold', textColor=DARK_BLUE, spaceBefore=8, spaceAfter=4)
    style_body = ParagraphStyle('body', fontSize=9, fontName='Helvetica', textColor=colors.HexColor('#374151'), leading=14)
    style_small = ParagraphStyle('small', fontSize=8, fontName='Helvetica', textColor=GRAY)
    style_center = ParagraphStyle('center', fontSize=9, fontName='Helvetica', alignment=TA_CENTER)

    elements = []

    # ── HEADER ──
    header_data = [[
        Paragraph("TRIUMPHANT COLLEGE", style_title),
    ]]
    header_sub = [[Paragraph(f"Monthly Reporting Summary — {month_name}", style_subtitle)]]

    header_table = Table([[Paragraph("TRIUMPHANT COLLEGE", style_title)]], colWidths=[17*cm])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), DARK_BLUE),
        ('ROUNDEDCORNERS', [8]),
        ('TOPPADDING', (0,0), (-1,-1), 14),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(header_table)

    sub_table = Table([[Paragraph(f"Monthly Reporting Summary — {month_name}", style_subtitle)]], colWidths=[17*cm])
    sub_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), MID_BLUE),
        ('ROUNDEDCORNERS', [8]),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
    ]))
    elements.append(sub_table)
    elements.append(Spacer(1, 0.4*cm))

    # ── SUMMARY STATS ──
    total_reports = len(reports)
    total_staff = len(all_staff)
    staff_reported = len(set(r.user_id for r in reports))
    compliance = round(staff_reported / total_staff * 100, 1) if total_staff > 0 else 0
    total_hours = sum(r.total_hours for r in reports)

    stats_data = [
        [
            Paragraph(f"<b>{total_reports}</b>\nTotal Reports", style_center),
            Paragraph(f"<b>{staff_reported}/{total_staff}</b>\nStaff Reported", style_center),
            Paragraph(f"<b>{compliance}%</b>\nCompliance Rate", style_center),
            Paragraph(f"<b>{total_hours}h</b>\nTotal Hours", style_center),
        ]
    ]
    stats_table = Table(stats_data, colWidths=[4.25*cm]*4)
    stats_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), LIGHT_BLUE),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#bfdbfe')),
        ('FONTNAME', (0,0), (-1,-1), 'Helvetica'),
        ('FONTSIZE', (0,0), (-1,-1), 9),
    ]))
    elements.append(stats_table)
    elements.append(Spacer(1, 0.5*cm))

    # ── STAFF SUMMARY TABLE ──
    elements.append(Paragraph("Staff Compliance Overview", style_h2))

    summary_header = ['#', 'Staff Member', 'Staff No', 'Reports', 'Total Hours', 'Status']
    summary_rows = [summary_header]

    user_reports_map = {}
    for r in reports:
        if r.user_id not in user_reports_map:
            user_reports_map[r.user_id] = []
        user_reports_map[r.user_id].append(r)

    for i, staff in enumerate(all_staff, 1):
        staff_reports = user_reports_map.get(staff.id, [])
        hours = sum(r.total_hours for r in staff_reports)
        reported = len(staff_reports) > 0
        summary_rows.append([
            str(i),
            staff.full_name,
            staff.staff_no,
            str(len(staff_reports)),
            f"{hours}h",
            "✓ Submitted" if reported else "✗ Missing"
        ])

    summary_table = Table(summary_rows, colWidths=[0.8*cm, 5*cm, 2.5*cm, 2*cm, 2.5*cm, 4.2*cm])
    summary_style = TableStyle([
        ('BACKGROUND', (0,0), (-1,0), DARK_BLUE),
        ('TEXTCOLOR', (0,0), (-1,0), WHITE),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('FONTSIZE', (0,0), (-1,-1), 8),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('ALIGN', (3,0), (4,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, LIGHT_GRAY]),
        ('GRID', (0,0), (-1,-1), 0.3, colors.HexColor('#e2e8f0')),
    ])
    # Color missing rows
    for i, staff in enumerate(all_staff, 1):
        staff_reports = user_reports_map.get(staff.id, [])
        if not staff_reports:
            summary_style.add('TEXTCOLOR', (5, i), (5, i), colors.HexColor('#dc2626'))
            summary_style.add('FONTNAME', (5, i), (5, i), 'Helvetica-Bold')
        else:
            summary_style.add('TEXTCOLOR', (5, i), (5, i), GREEN)
            summary_style.add('FONTNAME', (5, i), (5, i), 'Helvetica-Bold')

    summary_table.setStyle(summary_style)
    elements.append(summary_table)
    elements.append(Spacer(1, 0.6*cm))

    # ── PER STAFF DETAIL ──
    elements.append(Paragraph("Detailed Staff Reports", style_h2))

    for staff in all_staff:
        staff_reports = user_reports_map.get(staff.id, [])
        if not staff_reports:
            continue

        elements.append(Spacer(1, 0.2*cm))

        # Staff header
        staff_header = Table([[
            Paragraph(f"{staff.full_name}  |  {staff.staff_no}", ParagraphStyle('sh', fontSize=10, fontName='Helvetica-Bold', textColor=WHITE)),
            Paragraph(f"{sum(r.total_hours for r in staff_reports)}h total  •  {len(staff_reports)} reports", ParagraphStyle('sr', fontSize=9, fontName='Helvetica', textColor=colors.HexColor('#bfdbfe'), alignment=1))
        ]], colWidths=[10*cm, 7*cm])
        staff_header.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), MID_BLUE),
            ('TOPPADDING', (0,0), (-1,-1), 7),
            ('BOTTOMPADDING', (0,0), (-1,-1), 7),
            ('LEFTPADDING', (0,0), (0,-1), 10),
        ]))
        elements.append(staff_header)

        for r in sorted(staff_reports, key=lambda x: x.week_start):
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()

            # Week header
            week_row = Table([[
                Paragraph(f"Week: {r.week_start} → {r.week_end}", ParagraphStyle('wk', fontSize=9, fontName='Helvetica-Bold', textColor=DARK_BLUE)),
                Paragraph(f"{r.total_hours}h", ParagraphStyle('wkh', fontSize=9, fontName='Helvetica-Bold', textColor=MID_BLUE, alignment=1))
            ]], colWidths=[13*cm, 4*cm])
            week_row.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), LIGHT_BLUE),
                ('TOPPADDING', (0,0), (-1,-1), 5),
                ('BOTTOMPADDING', (0,0), (-1,-1), 5),
                ('LEFTPADDING', (0,0), (0,-1), 10),
            ]))
            elements.append(week_row)

            if items:
                item_rows = [['Category', 'Activity', 'Hours', 'Qty']]
                for item in items:
                    item_rows.append([item.category, item.activity_title or '—', f"{item.hours}h", str(item.quantity or 1)])

                item_table = Table(item_rows, colWidths=[3*cm, 9.5*cm, 2.5*cm, 2*cm])
                item_table.setStyle(TableStyle([
                    ('BACKGROUND', (0,0), (-1,0), LIGHT_GRAY),
                    ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0,0), (-1,-1), 8),
                    ('TOPPADDING', (0,0), (-1,-1), 4),
                    ('BOTTOMPADDING', (0,0), (-1,-1), 4),
                    ('LEFTPADDING', (0,0), (0,-1), 10),
                    ('GRID', (0,0), (-1,-1), 0.3, colors.HexColor('#e2e8f0')),
                    ('ROWBACKGROUNDS', (0,1), (-1,-1), [WHITE, colors.HexColor('#fafafa')]),
                ]))
                elements.append(item_table)

        elements.append(Spacer(1, 0.3*cm))

    # ── FOOTER ──
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e2e8f0')))
    elements.append(Spacer(1, 0.2*cm))
    footer_text = f"Generated by TCRS  •  {month_name}  •  Triumphant College"
    elements.append(Paragraph(footer_text, ParagraphStyle('footer', fontSize=7, fontName='Helvetica', textColor=GRAY, alignment=TA_CENTER)))

    doc.build(elements)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=TCRS_Monthly_{year}_{month:02d}.pdf"}
    )


@router.get("/report/{report_id}")
def export_report_pdf(
    report_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
    from reportlab.lib.enums import TA_CENTER, TA_LEFT

    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.user_id != current_user.id and current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    staff = db.query(User).filter(User.id == report.user_id).first()
    items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == report_id).all()

    DARK_BLUE = colors.HexColor('#1e3a5f')
    MID_BLUE = colors.HexColor('#2d6a9f')
    LIGHT_BLUE = colors.HexColor('#eff6ff')
    LIGHT_GRAY = colors.HexColor('#f8fafc')
    GRAY = colors.HexColor('#64748b')
    WHITE = colors.white

    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=1.5*cm, bottomMargin=1.5*cm, leftMargin=2*cm, rightMargin=2*cm)

    style_white_center = ParagraphStyle('wc', fontSize=18, fontName='Helvetica-Bold', textColor=WHITE, alignment=TA_CENTER)
    style_sub = ParagraphStyle('sub', fontSize=10, fontName='Helvetica', textColor=colors.HexColor('#bfdbfe'), alignment=TA_CENTER)
    style_h2 = ParagraphStyle('h2', fontSize=12, fontName='Helvetica-Bold', textColor=DARK_BLUE, spaceBefore=10, spaceAfter=5)
    style_body = ParagraphStyle('body', fontSize=9, fontName='Helvetica', textColor=colors.HexColor('#374151'), leading=14)
    style_center = ParagraphStyle('center', fontSize=9, fontName='Helvetica', alignment=TA_CENTER)
    style_gray = ParagraphStyle('gray', fontSize=8, fontName='Helvetica', textColor=GRAY)

    elements = []

    # Header
    h = Table([[Paragraph("TRIUMPHANT COLLEGE — WEEKLY REPORT", style_white_center)]], colWidths=[17*cm])
    h.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), DARK_BLUE), ('TOPPADDING', (0,0), (-1,-1), 14), ('BOTTOMPADDING', (0,0), (-1,-1), 6)]))
    elements.append(h)

    sub = Table([[Paragraph(f"Week: {report.week_start}  →  {report.week_end}", style_sub)]], colWidths=[17*cm])
    sub.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), MID_BLUE), ('TOPPADDING', (0,0), (-1,-1), 6), ('BOTTOMPADDING', (0,0), (-1,-1), 10)]))
    elements.append(sub)
    elements.append(Spacer(1, 0.4*cm))

    # Info row
    info_data = [[
        Paragraph(f"<b>Staff:</b> {staff.full_name if staff else '—'}", style_body),
        Paragraph(f"<b>Staff No:</b> {staff.staff_no if staff else '—'}", style_body),
        Paragraph(f"<b>Total Hours:</b> {report.total_hours}h", style_body),
        Paragraph(f"<b>Status:</b> {report.status.replace('_',' ').title()}", style_body),
    ]]
    info_table = Table(info_data, colWidths=[4.25*cm]*4)
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), LIGHT_BLUE),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.3, colors.HexColor('#bfdbfe')),
        ('FONTSIZE', (0,0), (-1,-1), 8),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 0.4*cm))

    # Activities
    elements.append(Paragraph("Activities", style_h2))
    if items:
        act_rows = [['Category', 'Activity Title', 'Hours', 'Qty']]
        for item in items:
            act_rows.append([item.category, item.activity_title or '—', f"{item.hours}h", str(item.quantity or 1)])
        act_rows.append(['', 'TOTAL', f"{report.total_hours}h", ''])

        act_table = Table(act_rows, colWidths=[3*cm, 9.5*cm, 2.5*cm, 2*cm])
        act_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), DARK_BLUE),
            ('TEXTCOLOR', (0,0), (-1,0), WHITE),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTNAME', (0,-1), (-1,-1), 'Helvetica-Bold'),
            ('BACKGROUND', (0,-1), (-1,-1), LIGHT_BLUE),
            ('FONTSIZE', (0,0), (-1,-1), 8),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('LEFTPADDING', (0,0), (0,-1), 8),
            ('GRID', (0,0), (-1,-1), 0.3, colors.HexColor('#e2e8f0')),
            ('ROWBACKGROUNDS', (0,1), (-1,-2), [WHITE, LIGHT_GRAY]),
        ]))
        elements.append(act_table)
    else:
        elements.append(Paragraph("No activities recorded.", style_body))

    elements.append(Spacer(1, 0.4*cm))

    # Achievements, Challenges, Plan
    for label, value in [
        ("Achievements", report.achievements),
        ("Challenges / Risks", report.challenges),
        ("Plan for Next Week", report.next_week_plan)
    ]:
        if value:
            elements.append(Paragraph(label, style_h2))
            box = Table([[Paragraph(value, style_body)]], colWidths=[17*cm])
            box.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), LIGHT_GRAY),
                ('TOPPADDING', (0,0), (-1,-1), 8),
                ('BOTTOMPADDING', (0,0), (-1,-1), 8),
                ('LEFTPADDING', (0,0), (-1,-1), 10),
                ('ROUNDEDCORNERS', [6]),
            ]))
            elements.append(box)
            elements.append(Spacer(1, 0.2*cm))

    # Footer
    elements.append(Spacer(1, 0.4*cm))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#e2e8f0')))
    elements.append(Spacer(1, 0.2*cm))
    elements.append(Paragraph(f"Generated by TCRS  •  Triumphant College", ParagraphStyle('f', fontSize=7, fontName='Helvetica', textColor=GRAY, alignment=TA_CENTER)))

    doc.build(elements)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=TCRS_Report_{report.week_start}.pdf"}
    )


@router.get("/monthly/{year}/{month}/xlsx")
def export_monthly_xlsx(
    year: int, month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin", "hod"]:
        raise HTTPException(status_code=403, detail="Access denied")

    try:
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
        from openpyxl.utils import get_column_letter
    except ImportError:
        raise HTTPException(status_code=500, detail="openpyxl not installed. Run: pip install openpyxl")

    first_day = date(year, month, 1)
    last_day = date(year, month, calendar.monthrange(year, month)[1])
    month_name = f"{calendar.month_name[month]} {year}"

    reports = db.query(WeeklyReport).filter(
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end <= last_day,
        WeeklyReport.status == "approved"
    ).all()

    all_staff = db.query(User).filter(User.role == "staff", User.status == "active").all()

    wb = openpyxl.Workbook()

    # ── Styles ──
    DARK_BLUE = "1E3A5F"
    MID_BLUE  = "2D6A9F"
    LIGHT_BLUE = "EFF6FF"
    GREEN = "16A34A"
    RED   = "DC2626"
    GRAY  = "64748B"
    WHITE = "FFFFFF"
    LIGHT_GRAY = "F8FAFC"

    def hdr_font(color=WHITE, sz=11, bold=True):
        return Font(name="Calibri", bold=bold, color=color, size=sz)

    def hdr_fill(hex_color):
        return PatternFill("solid", fgColor=hex_color)

    def cell_border():
        s = Side(style="thin", color="E2E8F0")
        return Border(left=s, right=s, top=s, bottom=s)

    center = Alignment(horizontal="center", vertical="center")
    left   = Alignment(horizontal="left",   vertical="center")

    # ── Sheet 1: Summary ──
    ws1 = wb.active
    ws1.title = "Summary"
    ws1.sheet_view.showGridLines = False
    ws1.column_dimensions["A"].width = 4

    # Title
    ws1.merge_cells("B1:H1")
    ws1["B1"] = f"TRIUMPHANT COLLEGE — Monthly Report: {month_name}"
    ws1["B1"].font = Font(name="Calibri", bold=True, color=WHITE, size=16)
    ws1["B1"].fill = hdr_fill(DARK_BLUE)
    ws1["B1"].alignment = center
    ws1.row_dimensions[1].height = 36

    # Stats row
    ws1.row_dimensions[3].height = 50
    total_reports = len(reports)
    staff_reported = len(set(r.user_id for r in reports))
    compliance = round(staff_reported / len(all_staff) * 100, 1) if all_staff else 0
    total_hours = sum(r.total_hours or 0 for r in reports)

    stats = [
        ("B3", "D3", "Total Reports",  total_reports),
        ("E3", "F3", "Staff Reported", f"{staff_reported}/{len(all_staff)}"),
        ("G3", "G3", "Compliance",     f"{compliance}%"),
        ("H3", "H3", "Total Hours",    f"{total_hours}h"),
    ]
    for (start, end, label, val) in stats:
        ws1.merge_cells(f"{start}:{end}")
        c = ws1[start]
        c.fill = hdr_fill(MID_BLUE)
        c.font = Font(name="Calibri", bold=True, color=WHITE, size=11)
        c.alignment = center
        c.value = f"{label}\n{val}"

    # Staff summary table header
    headers = ["#", "Staff Name", "Staff No", "Reports", "Total Hours", "Status"]
    col_widths = [5, 28, 14, 10, 14, 16]
    for i, (h, w) in enumerate(zip(headers, col_widths), 2):
        col = get_column_letter(i)
        ws1.column_dimensions[col].width = w
        cell = ws1.cell(row=5, column=i, value=h)
        cell.font = hdr_font()
        cell.fill = hdr_fill(DARK_BLUE)
        cell.alignment = center
        cell.border = cell_border()
    ws1.row_dimensions[5].height = 22

    user_reports_map = defaultdict(list)
    for r in reports:
        user_reports_map[r.user_id].append(r)

    for idx, staff in enumerate(all_staff, 1):
        row = 5 + idx
        staff_reports = user_reports_map.get(staff.id, [])
        hours = sum(r.total_hours or 0 for r in staff_reports)
        reported = len(staff_reports) > 0
        fill = hdr_fill("F0FDF4") if reported else hdr_fill("FEF2F2")

        values = [idx, staff.full_name, staff.staff_no, len(staff_reports), f"{hours}h", "✓ Submitted" if reported else "✗ Missing"]
        for col_i, val in enumerate(values, 2):
            c = ws1.cell(row=row, column=col_i, value=val)
            c.border = cell_border()
            c.alignment = center if col_i != 3 else left
            c.fill = fill
            if col_i == 7:  # status
                c.font = Font(name="Calibri", bold=True, color=GREEN if reported else RED, size=10)
            else:
                c.font = Font(name="Calibri", size=10)
        ws1.row_dimensions[row].height = 18

    # ── Sheet 2: Detailed Data ──
    ws2 = wb.create_sheet("Detailed Data")
    ws2.sheet_view.showGridLines = False
    ws2.column_dimensions["A"].width = 4

    det_headers = ["Staff Name", "Staff No", "Week Start", "Week End", "Category", "Activity", "Hours", "Qty"]
    det_widths  = [24, 12, 14, 14, 18, 36, 10, 8]
    for i, (h, w) in enumerate(zip(det_headers, det_widths), 2):
        col = get_column_letter(i)
        ws2.column_dimensions[col].width = w
        cell = ws2.cell(row=1, column=i, value=h)
        cell.font = hdr_font()
        cell.fill = hdr_fill(DARK_BLUE)
        cell.alignment = center
        cell.border = cell_border()

    ws2.merge_cells("B0:I0") if False else None  # skip — no row 0
    det_row = 2
    shade = False
    for staff in all_staff:
        staff_reports = user_reports_map.get(staff.id, [])
        for r in sorted(staff_reports, key=lambda x: x.week_start):
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
            for item in items:
                fill = hdr_fill("F8FAFC") if shade else hdr_fill(WHITE)
                vals = [staff.full_name, staff.staff_no, str(r.week_start), str(r.week_end),
                        item.category, item.activity_title or "—", item.hours or 0, item.quantity or 1]
                for col_i, val in enumerate(vals, 2):
                    c = ws2.cell(row=det_row, column=col_i, value=val)
                    c.font = Font(name="Calibri", size=10)
                    c.fill = fill
                    c.border = cell_border()
                    c.alignment = center if col_i > 5 else left
                det_row += 1
            shade = not shade

    # ── Sheet 3: Category Summary ──
    ws3 = wb.create_sheet("Category Summary")
    ws3.sheet_view.showGridLines = False
    ws3.column_dimensions["A"].width = 4

    cat_headers = ["Staff Name", "Teaching", "Administration", "Research", "Community Service", "Other", "Total"]
    cat_widths  = [24, 14, 18, 14, 20, 10, 10]
    for i, (h, w) in enumerate(zip(cat_headers, cat_widths), 2):
        ws3.column_dimensions[get_column_letter(i)].width = w
        cell = ws3.cell(row=1, column=i, value=h)
        cell.font = hdr_font()
        cell.fill = hdr_fill(DARK_BLUE)
        cell.alignment = center
        cell.border = cell_border()

    CATEGORIES = ["Teaching", "Administration", "Research", "Community Service", "Other"]
    for idx, staff in enumerate(all_staff, 2):
        staff_reports = user_reports_map.get(staff.id, [])
        cat_hours = defaultdict(float)
        for r in staff_reports:
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
            for item in items:
                cat_hours[item.category] += item.hours or 0

        fill = hdr_fill("F8FAFC") if idx % 2 == 0 else hdr_fill(WHITE)
        total = sum(cat_hours.values())
        vals = [staff.full_name] + [round(cat_hours.get(c, 0), 1) for c in CATEGORIES] + [round(total, 1)]
        for col_i, val in enumerate(vals, 2):
            c = ws3.cell(row=idx, column=col_i, value=val)
            c.font = Font(name="Calibri", size=10, bold=(col_i == 8))
            c.fill = fill
            c.border = cell_border()
            c.alignment = left if col_i == 2 else center
        ws3.row_dimensions[idx].height = 18

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=TCRS_Monthly_{year}_{month:02d}.xlsx"}
    )
