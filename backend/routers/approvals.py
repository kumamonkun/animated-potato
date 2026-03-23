from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from models import User, WeeklyReport, ApprovalLog
from schemas import ApprovalAction
from routers.reports import get_current_user
from routers.notifications import create_notification
from email_service import email_report_approved, email_report_rejected, email_report_changes_requested, email_report_submitted
import threading

router = APIRouter()

class BulkAction(BaseModel):
    report_ids: List[str]
    action: str
    comment: Optional[str] = None

def _do_action(report, action, comment, current_user, db):
    """Shared logic for single and bulk actions."""
    report.status = action
    report.approver_id = current_user.id
    log = ApprovalLog(
        weekly_report_id=report.id,
        action=action,
        comment=comment,
        actor_id=current_user.id
    )
    db.add(log)
    notif_map = {
        "approved": ("✅ Report Approved", f"Your report for {report.week_start} → {report.week_end} has been approved.", "success"),
        "rejected": ("❌ Report Rejected", f"Your report for {report.week_start} → {report.week_end} was rejected. {comment or ''}", "error"),
        "changes_requested": ("✏️ Changes Requested", f"Changes requested on your report for {report.week_start} → {report.week_end}. {comment or ''}", "warning"),
    }
    title, message, ntype = notif_map[action]
    create_notification(db, report.user_id, title, message, ntype)

    # Send email in background thread so it doesn't block the API
    author = db.query(User).filter(User.id == report.user_id).first()
    if author:
        def send_bg():
            if action == "approved":
                email_report_approved(author.email, author.full_name, str(report.week_start), str(report.week_end), current_user.full_name, comment or "")
            elif action == "rejected":
                email_report_rejected(author.email, author.full_name, str(report.week_start), str(report.week_end), current_user.full_name, comment or "")
            elif action == "changes_requested":
                email_report_changes_requested(author.email, author.full_name, str(report.week_start), str(report.week_end), current_user.full_name, comment or "")
        threading.Thread(target=send_bg, daemon=True).start()

@router.get("/pending")
def get_pending_reports(
    department_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    reports = db.query(WeeklyReport).filter(WeeklyReport.status == "submitted").all()

    result = []
    for r in reports:
        author = db.query(User).filter(User.id == r.user_id).first()
        # HOD department filter — HODs only see their department's staff
        if current_user.role == "hod" and current_user.department_id:
            if not author or author.department_id != current_user.department_id:
                continue
        # Optional explicit department filter (for HR)
        if department_id and author and author.department_id != department_id:
            continue
        result.append({
            "id": r.id,
            "week_start": str(r.week_start),
            "week_end": str(r.week_end),
            "status": r.status,
            "total_hours": r.total_hours,
            "submitted_at": r.submitted_at.isoformat() if r.submitted_at else None,
            "achievements": r.achievements,
            "challenges": r.challenges,
            "user_id": r.user_id,
            "staff_name": author.full_name if author else "Unknown",
            "staff_no": author.staff_no if author else "",
            "department_id": author.department_id if author else None,
        })
    return result

@router.post("/{report_id}/action")
def action_report(
    report_id: str,
    action: ApprovalAction,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.status != "submitted":
        raise HTTPException(status_code=400, detail="Report is not in submitted state")
    valid_actions = ["approved", "rejected", "changes_requested"]
    if action.action not in valid_actions:
        raise HTTPException(status_code=400, detail=f"Action must be one of {valid_actions}")
    _do_action(report, action.action, action.comment, current_user, db)
    db.commit()
    return {"message": f"Report {action.action} successfully"}

@router.post("/bulk-action")
def bulk_action(
    data: BulkAction,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    valid_actions = ["approved", "rejected", "changes_requested"]
    if data.action not in valid_actions:
        raise HTTPException(status_code=400, detail=f"Action must be one of {valid_actions}")

    success, failed = 0, 0
    for report_id in data.report_ids:
        report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
        if not report or report.status != "submitted":
            failed += 1
            continue
        _do_action(report, data.action, data.comment, current_user, db)
        success += 1

    db.commit()
    return {
        "message": f"{success} report(s) {data.action} successfully",
        "success": success,
        "failed": failed
    }
