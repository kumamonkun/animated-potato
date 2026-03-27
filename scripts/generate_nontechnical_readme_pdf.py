from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_FILE = ROOT / "TCRS_Readme_NonTechnical_Overview.pdf"

NAVY = colors.HexColor("#14324A")
SLATE = colors.HexColor("#4A6072")
GOLD = colors.HexColor("#D6A756")
CREAM = colors.HexColor("#F7F4EE")
PAPER = colors.HexColor("#FFFDFC")
MIST = colors.HexColor("#EEF4F7")
SAND = colors.HexColor("#F9F1E3")
INK = colors.HexColor("#22313F")
LINE = colors.HexColor("#D6E0E7")
WHITE = colors.white


def build_styles():
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="CoverEyebrow",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=14,
            alignment=TA_CENTER,
            textColor=WHITE,
            spaceAfter=10,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CoverTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=28,
            leading=32,
            alignment=TA_CENTER,
            textColor=WHITE,
            spaceAfter=10,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CoverSubtitle",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=12,
            leading=18,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#E7EEF4"),
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Tagline",
            parent=styles["BodyText"],
            fontName="Helvetica-Oblique",
            fontSize=10,
            leading=14,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#DCE6ED"),
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SectionHeading",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            textColor=NAVY,
            spaceBefore=6,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="Body",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=11,
            leading=16,
            textColor=INK,
            spaceAfter=8,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CardTitle",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=14,
            textColor=NAVY,
            spaceAfter=4,
        )
    )
    styles.add(
        ParagraphStyle(
            name="CardBody",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=10,
            leading=14,
            textColor=INK,
            spaceAfter=0,
        )
    )
    styles.add(
        ParagraphStyle(
            name="SmallNote",
            parent=styles["BodyText"],
            fontName="Helvetica-Oblique",
            fontSize=9,
            leading=13,
            textColor=SLATE,
            spaceAfter=0,
        )
    )
    styles.add(
        ParagraphStyle(
            name="StepNumber",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=14,
            leading=14,
            alignment=TA_CENTER,
            textColor=WHITE,
        )
    )
    styles.add(
        ParagraphStyle(
            name="StatNumber",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=24,
            alignment=TA_CENTER,
            textColor=NAVY,
            spaceAfter=2,
        )
    )
    styles.add(
        ParagraphStyle(
            name="StatLabel",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            alignment=TA_CENTER,
            textColor=SLATE,
        )
    )
    return styles


def box(content, background=PAPER, border=LINE, padding=12):
    table = Table([[content]], colWidths=[6.7 * inch], hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), background),
                ("BOX", (0, 0), (-1, -1), 0.8, border),
                ("LEFTPADDING", (0, 0), (-1, -1), padding),
                ("RIGHTPADDING", (0, 0), (-1, -1), padding),
                ("TOPPADDING", (0, 0), (-1, -1), padding),
                ("BOTTOMPADDING", (0, 0), (-1, -1), padding),
            ]
        )
    )
    return table


def stat_card(number, label, styles):
    content = [
        Paragraph(number, styles["StatNumber"]),
        Spacer(1, 2),
        Paragraph(label, styles["StatLabel"]),
    ]
    table = Table([[content]], colWidths=[2.1 * inch], hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), PAPER),
                ("BOX", (0, 0), (-1, -1), 0.8, LINE),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 14),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 14),
            ]
        )
    )
    return table


def card(title, body, styles, width=3.25 * inch, background=PAPER):
    content = [
        Paragraph(title, styles["CardTitle"]),
        Paragraph(body, styles["CardBody"]),
    ]
    table = Table([[content]], colWidths=[width], hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), background),
                ("BOX", (0, 0), (-1, -1), 0.8, LINE),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
            ]
        )
    )
    return table


def workflow_step(number, text, styles):
    badge = Table([[Paragraph(str(number), styles["StepNumber"])]], colWidths=[0.42 * inch], rowHeights=[0.42 * inch])
    badge.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), NAVY),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("BOX", (0, 0), (-1, -1), 0.8, NAVY),
            ]
        )
    )
    row = Table(
        [[badge, Paragraph(text, styles["Body"])]],
        colWidths=[0.6 * inch, 5.95 * inch],
        hAlign="LEFT",
    )
    row.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), PAPER),
                ("BOX", (0, 0), (-1, -1), 0.8, LINE),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    return row


def build_story():
    styles = build_styles()
    story = []

    cover_note = box(
        [
            Paragraph(
                "This document explains what the system does, who it helps, and why it matters without going into technical setup details.",
                styles["Body"],
            ),
            Spacer(1, 4),
            Paragraph(
                "Prepared for sharing with non-technical stakeholders.",
                styles["SmallNote"],
            ),
        ],
        background=WHITE,
        border=colors.HexColor("#D7E0E8"),
        padding=16,
    )

    story.extend(
        [
            Spacer(1, 0.9 * inch),
            Paragraph("TRIUMPHANT COLLEGE", styles["CoverEyebrow"]),
            Paragraph("TCRS", styles["CoverTitle"]),
            Paragraph("Triumphant College Reporting System", styles["CoverSubtitle"]),
            Paragraph(
                "A non-technical overview prepared from the project README",
                styles["Tagline"],
            ),
            Spacer(1, 0.45 * inch),
            cover_note,
            Spacer(1, 1.25 * inch),
            Paragraph(
                "Digital reporting, structured approvals, and clearer institutional visibility.",
                styles["Tagline"],
            ),
            PageBreak(),
        ]
    )

    story.append(Paragraph("Executive Summary", styles["SectionHeading"]))
    story.append(
        box(
            Paragraph(
                "TCRS is a college reporting platform that replaces manual weekly reporting with a structured digital process. Staff submit work reports, Heads of Department review them, and leadership gains clearer oversight through dashboards, summaries, and exports.",
                styles["Body"],
            ),
            background=MIST,
            border=colors.HexColor("#C8D7E2"),
        )
    )
    story.append(Spacer(1, 0.18 * inch))

    stat_row = Table(
        [[
            stat_card("4", "core user groups", styles),
            stat_card("1", "shared reporting system", styles),
            stat_card("3", "main outcomes: visibility, accountability, speed", styles),
        ]],
        colWidths=[2.22 * inch, 2.22 * inch, 2.22 * inch],
        hAlign="LEFT",
    )
    stat_row.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP")]))
    story.append(stat_row)
    story.append(Spacer(1, 0.2 * inch))

    story.append(Paragraph("What TCRS Helps The College Do", styles["SectionHeading"]))
    help_grid = Table(
        [
            [
                card(
                    "Digitize reporting",
                    "Move from paper-based or informal reporting to a consistent digital workflow.",
                    styles,
                    background=PAPER,
                ),
                card(
                    "Improve accountability",
                    "Make deadlines, approvals, and follow-up actions visible to the right people.",
                    styles,
                    background=SAND,
                ),
            ],
            [
                card(
                    "Support leadership",
                    "Provide dashboards, monthly summaries, and downloadable reports for decision-making.",
                    styles,
                    background=SAND,
                ),
                card(
                    "Strengthen oversight",
                    "Keep a clear record of actions taken in the system for audit and review purposes.",
                    styles,
                    background=PAPER,
                ),
            ],
        ],
        colWidths=[3.3 * inch, 3.3 * inch],
        rowHeights=None,
        hAlign="LEFT",
    )
    help_grid.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.append(help_grid)
    story.append(Spacer(1, 0.08 * inch))

    story.append(Paragraph("How The Workflow Works", styles["SectionHeading"]))
    story.extend(
        [
            workflow_step(1, "Staff submit weekly activity reports.", styles),
            Spacer(1, 8),
            workflow_step(
                2,
                "Heads of Department review each report and can approve it, reject it, or request changes.",
                styles,
            ),
            Spacer(1, 8),
            workflow_step(
                3,
                "Approved reports feed into monthly summaries and broader performance views.",
                styles,
            ),
            Spacer(1, 8),
            workflow_step(
                4,
                "HR and Admin users monitor activity, manage users, and export reports when needed.",
                styles,
            ),
            PageBreak(),
        ]
    )

    story.append(Paragraph("Main Benefits", styles["SectionHeading"]))
    benefit_grid = Table(
        [
            [
                card("Faster reporting", "Role-based templates and guided forms make reporting easier to complete.", styles),
                card("Fewer missed submissions", "Deadline reminders and status tracking reduce follow-up effort.", styles),
            ],
            [
                card("Better visibility", "Dashboards and monthly compilations make progress easier to understand.", styles),
                card("Stronger control", "Approval workflows, audit trails, and user roles support governance.", styles),
            ],
            [
                card("Flexible access", "The system supports desktop, tablet, and mobile use.", styles),
                card("Safer day-to-day use", "Offline draft saving helps prevent work from being lost.", styles),
            ],
        ],
        colWidths=[3.3 * inch, 3.3 * inch],
        hAlign="LEFT",
    )
    benefit_grid.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.append(benefit_grid)
    story.append(Spacer(1, 0.08 * inch))

    story.append(Paragraph("Who Uses It", styles["SectionHeading"]))
    role_table = Table(
        [
            ["Role", "Main use"],
            ["Staff", "Submit weekly reports, track progress, and view KPI results."],
            ["HOD", "Review department reports and manage approvals."],
            ["HR", "Monitor dashboards, export data, and manage users."],
            ["Admin", "Full oversight, settings, and system-wide management."],
        ],
        colWidths=[1.2 * inch, 5.5 * inch],
        hAlign="LEFT",
    )
    role_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 10),
                ("LEADING", (0, 0), (-1, -1), 14),
                ("GRID", (0, 0), (-1, -1), 0.5, LINE),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, CREAM]),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(role_table)
    story.append(Spacer(1, 0.18 * inch))

    story.append(Paragraph("Key Capabilities", styles["SectionHeading"]))
    capability_grid = Table(
        [
            [
                card("Weekly reporting", "Structured weekly submissions with built-in form checks.", styles, background=MIST),
                card("Approvals", "Department review flow for approval, rejection, or changes.", styles, background=MIST),
            ],
            [
                card("Monthly summaries", "Approved reports roll up into broader monthly views.", styles, background=SAND),
                card("KPI tracking", "Work can be measured against agreed targets.", styles, background=SAND),
            ],
            [
                card("Notifications", "Important system events can trigger communication.", styles, background=MIST),
                card("Exports and records", "PDF, Excel, and audit information support reporting and oversight.", styles, background=MIST),
            ],
        ],
        colWidths=[3.3 * inch, 3.3 * inch],
        hAlign="LEFT",
    )
    capability_grid.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.append(capability_grid)
    story.append(Spacer(1, 0.12 * inch))

    story.append(Paragraph("Why This Matters", styles["SectionHeading"]))
    story.append(
        box(
            Paragraph(
                "For a non-technical audience, the value of TCRS is straightforward: it makes reporting more organized, more visible, and easier to manage across the college. Instead of chasing paperwork or scattered updates, leadership gets one system for submissions, approvals, compliance, and reporting.",
                styles["Body"],
            ),
            background=MIST,
            border=colors.HexColor("#C8D7E2"),
        )
    )
    story.append(Spacer(1, 0.14 * inch))

    story.append(Paragraph("Source Note", styles["SectionHeading"]))
    story.append(
        box(
            Paragraph(
                "This PDF was adapted from the project README and simplified for general sharing. Technical setup details, software dependencies, and developer instructions were intentionally left out.",
                styles["SmallNote"],
            ),
            background=CREAM,
            border=LINE,
        )
    )

    return story


def draw_cover(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(CREAM)
    canvas.rect(0, 0, A4[0], A4[1], stroke=0, fill=1)

    canvas.setFillColor(NAVY)
    canvas.rect(0, A4[1] - 300, A4[0], 300, stroke=0, fill=1)

    canvas.setFillColor(GOLD)
    canvas.rect(56, A4[1] - 118, 120, 5, stroke=0, fill=1)

    canvas.setStrokeColor(colors.HexColor("#C9D6E0"))
    canvas.setLineWidth(1)
    canvas.line(56, 88, A4[0] - 56, 88)

    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(SLATE)
    canvas.drawString(56, 70, "Triumphant College")
    canvas.drawRightString(A4[0] - 56, 70, "Non-technical overview")
    canvas.restoreState()


def draw_inside_page(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(CREAM)
    canvas.rect(0, 0, A4[0], A4[1], stroke=0, fill=1)

    canvas.setFillColor(NAVY)
    canvas.rect(0, A4[1] - 42, A4[0], 42, stroke=0, fill=1)

    canvas.setFont("Helvetica-Bold", 10)
    canvas.setFillColor(WHITE)
    canvas.drawString(56, A4[1] - 27, "TCRS | Triumphant College Reporting System")

    canvas.setStrokeColor(colors.HexColor("#D7E0E8"))
    canvas.setLineWidth(1)
    canvas.line(56, 36, A4[0] - 56, 36)

    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(SLATE)
    canvas.drawString(56, 22, "Prepared for non-technical stakeholders")
    canvas.drawRightString(A4[0] - 56, 22, f"Page {canvas.getPageNumber()}")
    canvas.restoreState()


def main():
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(OUTPUT_FILE),
        pagesize=A4,
        rightMargin=56,
        leftMargin=56,
        topMargin=54,
        bottomMargin=48,
        title="TCRS Non-Technical Overview",
        author="Codex",
        subject="Non-technical overview of the TCRS project",
    )
    doc.build(build_story(), onFirstPage=draw_cover, onLaterPages=draw_inside_page)
    print(OUTPUT_FILE)


if __name__ == "__main__":
    main()
