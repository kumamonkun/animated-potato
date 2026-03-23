from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, Integer, Boolean, DateTime
from pydantic import BaseModel
from typing import Optional
from database import get_db, Base
from models import User, WeeklyReport
from routers.reports import get_current_user
from datetime import date, datetime, timedelta
import uuid

def gen_uuid():
    return str(uuid.uuid4())

# ── Model ──
class DeadlineConfig(Base):
    __tablename__ = "deadline_configs"
    id = Column(String, primary_key=True, default=gen_uuid)
    # Day of week: 0=Monday ... 6=Sunday
    submission_day = Column(Integer, default=4)      # Friday
    submission_hour = Column(Integer, default=17)    # 5 PM
    approval_day = Column(Integer, default=0)        # Monday
    approval_hour = Column(Integer, default=17)      # 5 PM
    active = Column(Boolean, default=True)
    updated_at = Column(DateTime, default=datetime.utcnow)

router = APIRouter()

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

class DeadlineUpdate(BaseModel):
    submission_day: int   # 0-6
    submission_hour: int  # 0-23
    approval_day: int
    approval_hour: int

def get_or_create_config(db: Session) -> DeadlineConfig:
    config = db.query(DeadlineConfig).filter(DeadlineConfig.active == True).first()
    if not config:
        config = DeadlineConfig()
        db.add(config)
        db.commit()
        db.refresh(config)
    return config

def calculate_deadline_info(config: DeadlineConfig):
    """Calculate next deadline and time remaining."""
    now = datetime.utcnow()
    today = now.weekday()  # 0=Mon

    # Find next submission deadline day
    days_until = (config.submission_day - today) % 7
    if days_until == 0 and now.hour >= config.submission_hour:
        days_until = 7  # already passed today, next week

    next_deadline = now + timedelta(days=days_until)
    next_deadline = next_deadline.replace(
        hour=config.submission_hour, minute=0, second=0, microsecond=0
    )

    time_left = next_deadline - now
    hours_left = int(time_left.total_seconds() // 3600)
    minutes_left = int((time_left.total_seconds() % 3600) // 60)

    is_urgent = hours_left < 24
    is_overdue = False  # deadline hasn't passed if we got here

    return {
        "next_deadline": next_deadline.isoformat(),
        "deadline_day": DAYS[config.submission_day],
        "deadline_hour": config.submission_hour,
        "hours_left": hours_left,
        "minutes_left": minutes_left,
        "days_left": days_until,
        "is_urgent": is_urgent,
        "is_overdue": is_overdue,
        "deadline_label": f"{DAYS[config.submission_day]} at {config.submission_hour:02d}:00"
    }

def get_current_week_bounds():
    today = date.today()
    week_start = today - timedelta(days=today.weekday())  # Monday
    week_end = week_start + timedelta(days=6)  # Sunday
    return week_start, week_end

@router.get("/config")
def get_deadline_config(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    config = get_or_create_config(db)
    info = calculate_deadline_info(config)
    return {
        "submission_day": config.submission_day,
        "submission_hour": config.submission_hour,
        "approval_day": config.approval_day,
        "approval_hour": config.approval_hour,
        "submission_day_name": DAYS[config.submission_day],
        "approval_day_name": DAYS[config.approval_day],
        **info
    }

@router.patch("/config")
def update_deadline_config(
    data: DeadlineUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    if not (0 <= data.submission_day <= 6):
        raise HTTPException(status_code=400, detail="submission_day must be 0-6 (Mon-Sun)")
    if not (0 <= data.submission_hour <= 23):
        raise HTTPException(status_code=400, detail="submission_hour must be 0-23")

    config = get_or_create_config(db)
    config.submission_day = data.submission_day
    config.submission_hour = data.submission_hour
    config.approval_day = data.approval_day
    config.approval_hour = data.approval_hour
    config.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(config)
    return {"message": "Deadline updated", "submission_day": DAYS[config.submission_day], "submission_hour": config.submission_hour}

@router.get("/staff-compliance")
def get_staff_compliance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns which staff have/haven't submitted for the current week."""
    if current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    config = get_or_create_config(db)
    week_start, week_end = get_current_week_bounds()
    deadline_info = calculate_deadline_info(config)

    all_staff = db.query(User).filter(User.role == "staff", User.status == "active").all()

    staff_status = []
    for staff in all_staff:
        report = db.query(WeeklyReport).filter(
            WeeklyReport.user_id == staff.id,
            WeeklyReport.week_start >= week_start,
            WeeklyReport.week_start <= week_end
        ).first()

        if report:
            status = report.status
            submitted = report.submitted_at is not None
        else:
            status = "missing"
            submitted = False

        overdue = not submitted and deadline_info["hours_left"] <= 0

        staff_status.append({
            "id": staff.id,
            "name": staff.full_name,
            "staff_no": staff.staff_no,
            "report_status": status,
            "submitted": submitted,
            "overdue": overdue,
            "report_id": report.id if report else None
        })

    submitted_count = len([s for s in staff_status if s["submitted"]])
    missing_count = len([s for s in staff_status if not s["submitted"]])
    overdue_count = len([s for s in staff_status if s["overdue"]])

    return {
        "week_start": str(week_start),
        "week_end": str(week_end),
        "deadline": deadline_info,
        "submitted": submitted_count,
        "missing": missing_count,
        "overdue": overdue_count,
        "total_staff": len(all_staff),
        "compliance_rate": round(submitted_count / len(all_staff) * 100, 1) if all_staff else 0,
        "staff": staff_status
    }

@router.get("/my-status")
def get_my_deadline_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns deadline info + whether current staff member has submitted this week."""
    config = get_or_create_config(db)
    week_start, week_end = get_current_week_bounds()
    deadline_info = calculate_deadline_info(config)

    report = db.query(WeeklyReport).filter(
        WeeklyReport.user_id == current_user.id,
        WeeklyReport.week_start >= week_start,
        WeeklyReport.week_start <= week_end
    ).first()

    has_submitted = report is not None and report.submitted_at is not None
    is_draft = report is not None and report.status == "draft"
    is_overdue = not has_submitted and deadline_info["hours_left"] <= 0

    return {
        **deadline_info,
        "has_submitted_this_week": has_submitted,
        "is_draft": is_draft,
        "is_overdue": is_overdue,
        "report_id": report.id if report else None,
        "report_status": report.status if report else None,
        "week_start": str(week_start),
        "week_end": str(week_end)
    }
