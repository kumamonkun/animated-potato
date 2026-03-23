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
    last_day = date(year, month, calendar.monthrange(year, month)[1])

    reports = db.query(WeeklyReport).filter(
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end <= last_day,
        WeeklyReport.status == "approved"
    ).all()

    all_users = db.query(User).filter(User.role == "staff", User.status == "active").all()
    user_map = {u.id: u for u in all_users}

    staff_summaries = []
    for user in all_users:
        user_reports = [r for r in reports if r.user_id == user.id]
        if not user_reports:
            continue
        all_items = []
        for r in user_reports:
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
            all_items.extend(items)

        category_hours = defaultdict(float)
        for item in all_items:
            category_hours[item.category] += item.hours

        staff_summaries.append({
            "user_id": user.id,
            "name": user.full_name,
            "staff_no": user.staff_no,
            "total_reports": len(user_reports),
            "total_hours": sum(r.total_hours for r in user_reports),
            "category_breakdown": dict(category_hours),
            "reports": [
                {
                    "id": r.id,
                    "week_start": str(r.week_start),
                    "week_end": str(r.week_end),
                    "total_hours": r.total_hours,
                    "status": r.status
                } for r in user_reports
            ]
        })

    month_name = calendar.month_name[month]
    return {
        "month": month,
        "year": year,
        "month_name": f"{month_name} {year}",
        "total_approved_reports": len(reports),
        "total_staff_reported": len(staff_summaries),
        "total_staff": len(all_users),
        "compliance_rate": round(len(staff_summaries) / len(all_users) * 100, 1) if all_users else 0,
        "staff_summaries": staff_summaries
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
    last_day = date(year, month, calendar.monthrange(year, month)[1])

    reports = db.query(WeeklyReport).filter(
        WeeklyReport.user_id == user_id,
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end <= last_day,
        WeeklyReport.status == "approved"
    ).all()

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    detailed_reports = []
    for r in reports:
        items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
        detailed_reports.append({
            "id": r.id,
            "week_start": str(r.week_start),
            "week_end": str(r.week_end),
            "total_hours": r.total_hours,
            "achievements": r.achievements,
            "challenges": r.challenges,
            "next_week_plan": r.next_week_plan,
            "items": [{"category": i.category, "activity_title": i.activity_title, "hours": i.hours, "quantity": i.quantity} for i in items]
        })

    return {
        "user": {"id": user.id, "name": user.full_name, "staff_no": user.staff_no, "email": user.email},
        "month_name": f"{calendar.month_name[month]} {year}",
        "year": year,
        "month": month,
        "total_hours": sum(r.total_hours for r in reports),
        "total_reports": len(reports),
        "reports": detailed_reports
    }
