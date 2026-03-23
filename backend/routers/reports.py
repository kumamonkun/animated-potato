from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import User, WeeklyReport, WeeklyReportItem, ApprovalLog
from schemas import WeeklyReportCreate, WeeklyReportOut
from security import decode_token
from fastapi.security import OAuth2PasswordBearer
from datetime import datetime
import threading
from typing import List, Optional

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == payload.get("sub")).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/", response_model=WeeklyReportOut)
def create_report(data: WeeklyReportCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    existing = db.query(WeeklyReport).filter(
        WeeklyReport.user_id == current_user.id,
        WeeklyReport.week_start == data.week_start
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Report for this week already exists")
    total_hours = sum(item.hours for item in data.items)
    report = WeeklyReport(
        user_id=current_user.id,
        week_start=data.week_start,
        week_end=data.week_end,
        total_hours=total_hours,
        challenges=data.challenges,
        achievements=data.achievements,
        next_week_plan=data.next_week_plan,
        status="draft"
    )
    db.add(report)
    db.flush()
    for item in data.items:
        db.add(WeeklyReportItem(
            weekly_report_id=report.id,
            category=item.category,
            activity_title=item.activity_title,
            description=item.description,
            hours=item.hours,
            quantity=item.quantity
        ))
    db.commit()
    db.refresh(report)
    return report

@router.get("/")
def get_my_reports(
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(WeeklyReport).filter(WeeklyReport.user_id == current_user.id)
    if status:
        query = query.filter(WeeklyReport.status == status)
    query = query.order_by(WeeklyReport.week_start.desc())
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, -(-total // page_size)),
        "items": [
            {
                "id": r.id,
                "week_start": str(r.week_start),
                "week_end": str(r.week_end),
                "status": r.status,
                "total_hours": r.total_hours,
                "submitted_at": r.submitted_at.isoformat() if r.submitted_at else None,
                "challenges": r.challenges,
                "achievements": r.achievements,
                "next_week_plan": r.next_week_plan,
            } for r in items
        ]
    }

@router.get("/{report_id}/detail")
def get_report_detail(report_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.user_id != current_user.id and current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == report_id).all()
    logs = db.query(ApprovalLog).filter(ApprovalLog.weekly_report_id == report_id).order_by(ApprovalLog.created_at.desc()).all()
    approver = None
    if report.approver_id:
        approver = db.query(User).filter(User.id == report.approver_id).first()
    return {
        "id": report.id,
        "week_start": str(report.week_start),
        "week_end": str(report.week_end),
        "status": report.status,
        "total_hours": report.total_hours,
        "submitted_at": report.submitted_at.isoformat() if report.submitted_at else None,
        "created_at": report.created_at.isoformat() if report.created_at else None,
        "challenges": report.challenges,
        "achievements": report.achievements,
        "next_week_plan": report.next_week_plan,
        "approver": approver.full_name if approver else None,
        "items": [
            {
                "id": i.id,
                "category": i.category,
                "activity_title": i.activity_title,
                "description": i.description,
                "hours": i.hours,
                "quantity": i.quantity
            } for i in items
        ],
        "logs": [
            {
                "action": l.action,
                "comment": l.comment,
                "created_at": l.created_at.isoformat() if l.created_at else None
            } for l in logs
        ]
    }

@router.put("/{report_id}")
def update_report(report_id: str, data: WeeklyReportCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    report = db.query(WeeklyReport).filter(
        WeeklyReport.id == report_id,
        WeeklyReport.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status not in ["draft", "changes_requested"]:
        raise HTTPException(status_code=400, detail="Only draft or changes_requested reports can be edited")
    report.week_start = data.week_start
    report.week_end = data.week_end
    report.challenges = data.challenges
    report.achievements = data.achievements
    report.next_week_plan = data.next_week_plan
    report.total_hours = sum(item.hours for item in data.items)
    db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == report_id).delete()
    for item in data.items:
        db.add(WeeklyReportItem(
            weekly_report_id=report.id,
            category=item.category,
            activity_title=item.activity_title,
            description=item.description,
            hours=item.hours,
            quantity=item.quantity
        ))
    db.commit()
    db.refresh(report)
    return {"message": "Report updated successfully"}

@router.patch("/{report_id}/submit", response_model=WeeklyReportOut)
def submit_report(report_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    report = db.query(WeeklyReport).filter(
        WeeklyReport.id == report_id,
        WeeklyReport.user_id == current_user.id
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status not in ["draft", "changes_requested"]:
        raise HTTPException(status_code=400, detail="Only draft or changes_requested reports can be submitted")
    report.status = "submitted"
    report.submitted_at = datetime.utcnow()
    db.commit()
    db.refresh(report)

    # Notify HODs by email in background
    try:
        from email_service import email_report_submitted
        hods = db.query(User).filter(
            User.role.in_(["hod", "hr", "admin"]),
            User.status == "active"
        ).all()
        staff = current_user
        r = report
        def notify_hods():
            for hod in hods:
                email_report_submitted(
                    hod.email, hod.full_name, staff.full_name,
                    str(r.week_start), str(r.week_end), r.total_hours
                )
        threading.Thread(target=notify_hods, daemon=True).start()
    except Exception:
        pass

    return report

@router.get("/{report_id}", response_model=WeeklyReportOut)
def get_report(report_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report
