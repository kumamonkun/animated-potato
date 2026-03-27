from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import User, WeeklyReport, WeeklyReportItem, Department
from routers.reports import get_current_user
from collections import defaultdict
import calendar
from datetime import date

router = APIRouter()

@router.get("/monthly/{year}/{month}")
def get_monthly_summary(
    year: int, month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin", "hod"]:
        raise HTTPException(status_code=403, detail="Access denied")

    first_day = date(year, month, 1)
    last_day  = date(year, month, calendar.monthrange(year, month)[1])

    # All reports for this month (any status)
    all_reports = db.query(WeeklyReport).filter(
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end   <= last_day,
    ).all()

    approved_reports = [r for r in all_reports if r.status == "approved"]

    all_staff = db.query(User).filter(User.role == "staff", User.status == "active").all()

    staff_summaries = []
    for user in all_staff:
        user_reports = [r for r in all_reports if r.user_id == user.id]
        approved     = [r for r in user_reports if r.status == "approved"]
        pending      = [r for r in user_reports if r.status in ["submitted", "changes_requested"]]
        drafts       = [r for r in user_reports if r.status == "draft"]

        # Determine submission status for colour-coding in UI
        if approved:
            submission_status = "approved"
        elif pending:
            submission_status = "pending"
        elif drafts:
            submission_status = "draft"
        else:
            submission_status = "missing"

        # Category breakdown only from approved reports
        all_items = []
        for r in approved:
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
            all_items.extend(items)

        category_hours = defaultdict(float)
        for item in all_items:
            category_hours[item.category] += item.hours

        staff_summaries.append({
            "user_id":            user.id,
            "name":               user.full_name,
            "staff_no":           user.staff_no,
            "department":         user.department.name if user.department else None,
            "submission_status":  submission_status,
            "total_approved_reports": len(approved),
            "total_reports":      len(user_reports),
            "total_hours":        sum(r.total_hours for r in approved),
            "category_breakdown": dict(category_hours),
            "reports": [
                {
                    "id":          r.id,
                    "week_start":  str(r.week_start),
                    "week_end":    str(r.week_end),
                    "total_hours": r.total_hours,
                    "status":      r.status
                } for r in user_reports
            ]
        })

    submitted_count = sum(1 for s in staff_summaries if s["submission_status"] != "missing")
    month_name = calendar.month_name[month]
    return {
        "month":                   month,
        "year":                    year,
        "month_name":              f"{month_name} {year}",
        "total_approved_reports":  len(approved_reports),
        "total_staff_reported":    submitted_count,
        "total_staff":             len(all_staff),
        "compliance_rate":         round(submitted_count / len(all_staff) * 100, 1) if all_staff else 0,
        "staff_summaries":         staff_summaries
    }

@router.get("/monthly/{year}/{month}/staff/{user_id}")
def get_staff_monthly_detail(
    year: int, month: int, user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin", "hod"] and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")

    first_day = date(year, month, 1)
    last_day  = date(year, month, calendar.monthrange(year, month)[1])

    reports = db.query(WeeklyReport).filter(
        WeeklyReport.user_id    == user_id,
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end   <= last_day,
        WeeklyReport.status     == "approved"
    ).all()

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    detailed_reports = []
    for r in reports:
        items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
        detailed_reports.append({
            "id":            r.id,
            "week_start":    str(r.week_start),
            "week_end":      str(r.week_end),
            "total_hours":   r.total_hours,
            "achievements":  r.achievements,
            "challenges":    r.challenges,
            "next_week_plan":r.next_week_plan,
            "items": [
                {"category": i.category, "activity_title": i.activity_title,
                 "hours": i.hours, "quantity": i.quantity}
                for i in items
            ]
        })

    return {
        "user":        {"id": user.id, "name": user.full_name, "staff_no": user.staff_no, "email": user.email},
        "month_name":  f"{calendar.month_name[month]} {year}",
        "year":        year,
        "month":       month,
        "total_hours": sum(r.total_hours for r in reports),
        "total_reports": len(reports),
        "reports":     detailed_reports
    }
