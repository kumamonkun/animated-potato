from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, WeeklyReport, WeeklyReportItem, Department
from routers.reports import get_current_user
from collections import defaultdict
from datetime import date, timedelta
import calendar

router = APIRouter()

@router.get("/staff")
def staff_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    reports = db.query(WeeklyReport).filter(WeeklyReport.user_id == current_user.id).all()
    total = len(reports)
    approved = len([r for r in reports if r.status == "approved"])
    pending = len([r for r in reports if r.status == "submitted"])
    draft = len([r for r in reports if r.status == "draft"])
    changes = len([r for r in reports if r.status == "changes_requested"])
    rejected = len([r for r in reports if r.status == "rejected"])

    # Hours per week (last 8 weeks)
    today = date.today()
    weekly_hours = []
    for i in range(7, -1, -1):
        week_start = today - timedelta(weeks=i)
        week_end = week_start + timedelta(days=6)
        week_reports = [r for r in reports if r.week_start and week_start <= r.week_start <= week_end]
        total_hrs = sum(r.total_hours or 0 for r in week_reports)
        weekly_hours.append({
            "week": week_start.strftime("%b %d"),
            "hours": round(total_hrs, 1),
            "status": "approved" if any(r.status == "approved" for r in week_reports) else
                      "submitted" if any(r.status == "submitted" for r in week_reports) else
                      "draft" if week_reports else "missing"
        })

    # Category breakdown from approved reports
    category_hours = defaultdict(float)
    for r in [r for r in reports if r.status == "approved"]:
        items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
        for item in items:
            category_hours[item.category] += item.hours or 0

    sorted_reports = sorted(reports, key=lambda x: x.created_at or x.week_start, reverse=True)

    return {
        "user": current_user.full_name,
        "role": current_user.role,
        "total_reports": total,
        "approved": approved,
        "pending": pending,
        "draft": draft,
        "changes_requested": changes,
        "rejected": rejected,
        "status_chart": [
            {"name": "Approved", "value": approved, "color": "#16a34a"},
            {"name": "Pending", "value": pending, "color": "#d97706"},
            {"name": "Draft", "value": draft, "color": "#64748b"},
            {"name": "Rejected", "value": rejected, "color": "#dc2626"},
            {"name": "Changes", "value": changes, "color": "#c2410c"},
        ],
        "weekly_hours": weekly_hours,
        "category_chart": [
            {"name": k, "hours": round(v, 1)} for k, v in sorted(category_hours.items(), key=lambda x: -x[1])
        ],
        "recent_reports": [
            {
                "id": r.id,
                "week_start": str(r.week_start),
                "week_end": str(r.week_end),
                "status": r.status,
                "total_hours": r.total_hours,
                "submitted_at": r.submitted_at.isoformat() if r.submitted_at else None
            }
            for r in sorted_reports[:5]
        ]
    }

@router.get("/hr")
def hr_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    all_reports = db.query(WeeklyReport).all()
    all_users = db.query(User).filter(User.status == "active").all()
    total = len(all_reports)
    approved = len([r for r in all_reports if r.status == "approved"])
    pending = len([r for r in all_reports if r.status == "submitted"])
    draft = len([r for r in all_reports if r.status == "draft"])
    rejected = len([r for r in all_reports if r.status == "rejected"])
    changes = len([r for r in all_reports if r.status == "changes_requested"])

    # Submission trend — last 8 weeks
    today = date.today()
    submission_trend = []
    for i in range(7, -1, -1):
        week_start = today - timedelta(weeks=i)
        week_end = week_start + timedelta(days=6)
        week_reports = [r for r in all_reports if r.week_start and week_start <= r.week_start <= week_end]
        submission_trend.append({
            "week": week_start.strftime("%b %d"),
            "submitted": len(week_reports),
            "approved": len([r for r in week_reports if r.status == "approved"]),
            "pending": len([r for r in week_reports if r.status == "submitted"]),
        })

    # Department compliance
    depts = db.query(Department).all()
    dept_compliance = []
    for dept in depts:
        dept_staff = [u for u in all_users if u.department_id == dept.id and u.role == "staff"]
        if not dept_staff:
            continue
        dept_reports = [r for r in all_reports if r.user_id in [u.id for u in dept_staff]]
        dept_approved = len([r for r in dept_reports if r.status == "approved"])
        compliance = round(dept_approved / len(dept_reports) * 100, 1) if dept_reports else 0
        dept_compliance.append({
            "dept": dept.name[:12],
            "compliance": compliance,
            "staff": len(dept_staff),
            "reports": len(dept_reports)
        })

    # Per user summary
    user_map = {u.id: u for u in all_users}
    user_reports = defaultdict(list)
    for r in all_reports:
        user_reports[r.user_id].append(r)

    staff_summary = []
    for user in all_users:
        if user.role == "staff":
            urs = user_reports.get(user.id, [])
            uapproved = len([r for r in urs if r.status == "approved"])
            staff_summary.append({
                "id": user.id,
                "name": user.full_name,
                "staff_no": user.staff_no,
                "total": len(urs),
                "approved": uapproved,
                "pending": len([r for r in urs if r.status == "submitted"]),
                "draft": len([r for r in urs if r.status == "draft"]),
                "compliance": round(uapproved / len(urs) * 100, 1) if urs else 0
            })

    return {
        "total_reports": total,
        "total_staff": len([u for u in all_users if u.role == "staff"]),
        "approved": approved,
        "pending_approvals": pending,
        "compliance_rate": round((approved / total * 100), 1) if total > 0 else 0,
        "status_breakdown": {
            "approved": approved, "submitted": pending,
            "draft": draft, "rejected": rejected, "changes_requested": changes
        },
        "status_chart": [
            {"name": "Approved", "value": approved, "color": "#16a34a"},
            {"name": "Pending", "value": pending, "color": "#d97706"},
            {"name": "Draft", "value": draft, "color": "#64748b"},
            {"name": "Rejected", "value": rejected, "color": "#dc2626"},
            {"name": "Changes", "value": changes, "color": "#c2410c"},
        ],
        "submission_trend": submission_trend,
        "dept_compliance": dept_compliance,
        "staff_summary": sorted(staff_summary, key=lambda x: x["total"], reverse=True)
    }
