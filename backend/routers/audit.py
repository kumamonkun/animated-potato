from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, DateTime, Text
from sqlalchemy.sql import func
from pydantic import BaseModel
from typing import Optional
from database import get_db, Base
from models import User, WeeklyReport, ApprovalLog
from routers.reports import get_current_user
from datetime import datetime, date, timedelta
import uuid

def gen_uuid():
    return str(uuid.uuid4())

# ── Extended Audit Log Model ──
class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(String, primary_key=True, default=gen_uuid)
    actor_id = Column(String, nullable=True)
    actor_name = Column(String)
    actor_role = Column(String)
    action = Column(String, nullable=False)       # e.g. LOGIN, REGISTER, SUBMIT_REPORT
    entity_type = Column(String)                  # report, user, template, config
    entity_id = Column(String)
    detail = Column(Text)                         # human-readable description
    ip_address = Column(String)
    created_at = Column(DateTime, server_default=func.now())

router = APIRouter()

# ── Helper used by other routers ──
def log_action(
    db: Session,
    action: str,
    actor_id: str = None,
    actor_name: str = None,
    actor_role: str = None,
    entity_type: str = None,
    entity_id: str = None,
    detail: str = None,
    ip_address: str = None
):
    try:
        entry = AuditLog(
            actor_id=actor_id,
            actor_name=actor_name,
            actor_role=actor_role,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            detail=detail,
            ip_address=ip_address
        )
        db.add(entry)
        db.flush()
    except Exception as e:
        print(f"[AUDIT LOG ERROR] {e}")

ACTION_ICONS = {
    "LOGIN": "🔐", "LOGOUT": "🚪", "REGISTER": "👤",
    "CREATE_REPORT": "📝", "UPDATE_REPORT": "✏️", "SUBMIT_REPORT": "📤",
    "APPROVE_REPORT": "✅", "REJECT_REPORT": "❌", "CHANGES_REQUESTED": "↩️",
    "BULK_APPROVE": "✅✅", "BULK_REJECT": "❌❌",
    "CREATE_USER": "👤", "UPDATE_USER": "✏️", "DEACTIVATE_USER": "🚫",
    "CREATE_DEPT": "🏢", "DELETE_DEPT": "🗑️",
    "UPDATE_DEADLINE": "⏰", "UPDATE_EMAIL_CONFIG": "📧",
    "CREATE_TEMPLATE": "📋", "UPDATE_TEMPLATE": "✏️", "DELETE_TEMPLATE": "🗑️",
    "EXPORT_PDF": "📄", "EXPORT_XLSX": "📊",
    "UPDATE_PROFILE": "👤", "CHANGE_PASSWORD": "🔒", "RESET_PASSWORD": "🔑",
}

ACTION_COLORS = {
    "LOGIN": "#16a34a", "REGISTER": "#2563eb",
    "SUBMIT_REPORT": "#2563eb", "CREATE_REPORT": "#64748b",
    "APPROVE_REPORT": "#16a34a", "BULK_APPROVE": "#16a34a",
    "REJECT_REPORT": "#dc2626", "BULK_REJECT": "#dc2626",
    "CHANGES_REQUESTED": "#d97706",
    "DEACTIVATE_USER": "#dc2626", "DELETE_DEPT": "#dc2626", "DELETE_TEMPLATE": "#dc2626",
    "EXPORT_PDF": "#7c3aed", "EXPORT_XLSX": "#7c3aed",
    "UPDATE_DEADLINE": "#d97706", "UPDATE_EMAIL_CONFIG": "#d97706",
    "CHANGE_PASSWORD": "#c2410c", "RESET_PASSWORD": "#c2410c",
}

@router.get("/")
def get_audit_trail(
    page: int = 1,
    page_size: int = 20,
    action_filter: Optional[str] = None,
    actor_filter: Optional[str] = None,
    entity_type: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    # Build from both AuditLog and ApprovalLog tables
    audit_entries = []

    # ── From AuditLog table ──
    query = db.query(AuditLog)
    if action_filter:
        query = query.filter(AuditLog.action.ilike(f"%{action_filter}%"))
    if actor_filter:
        query = query.filter(AuditLog.actor_name.ilike(f"%{actor_filter}%"))
    if entity_type:
        query = query.filter(AuditLog.entity_type == entity_type)
    if date_from:
        query = query.filter(AuditLog.created_at >= date_from)
    if date_to:
        query = query.filter(AuditLog.created_at <= date_to + " 23:59:59")

    audit_logs = query.order_by(AuditLog.created_at.desc()).all()
    for log in audit_logs:
        audit_entries.append({
            "id": log.id,
            "created_at": log.created_at.isoformat() if log.created_at else None,
            "actor": log.actor_name or "System",
            "actor_role": log.actor_role,
            "action": log.action,
            "icon": ACTION_ICONS.get(log.action, "📌"),
            "color": ACTION_COLORS.get(log.action, "#475569"),
            "entity_type": log.entity_type,
            "entity_id": log.entity_id,
            "detail": log.detail,
            "source": "audit"
        })

    # ── From ApprovalLog table (existing data) ──
    approval_query = db.query(ApprovalLog, User, WeeklyReport).join(
        User, ApprovalLog.actor_id == User.id, isouter=True
    ).join(
        WeeklyReport, ApprovalLog.weekly_report_id == WeeklyReport.id, isouter=True
    )
    if actor_filter:
        approval_query = approval_query.filter(User.full_name.ilike(f"%{actor_filter}%"))
    if date_from:
        approval_query = approval_query.filter(ApprovalLog.created_at >= date_from)
    if date_to:
        approval_query = approval_query.filter(ApprovalLog.created_at <= date_to + " 23:59:59")

    approval_logs = approval_query.order_by(ApprovalLog.created_at.desc()).all()
    for log, actor, report in approval_logs:
        action_map = {
            "approved": "APPROVE_REPORT",
            "rejected": "REJECT_REPORT",
            "changes_requested": "CHANGES_REQUESTED"
        }
        action = action_map.get(log.action, log.action.upper())
        if action_filter and action_filter.upper() not in action:
            continue
        detail = f"Report {report.week_start if report else '?'} → {report.week_end if report else '?'}"
        if log.comment:
            detail += f" | Comment: {log.comment}"
        audit_entries.append({
            "id": f"approval-{log.id}",
            "created_at": log.created_at.isoformat() if log.created_at else None,
            "actor": actor.full_name if actor else "Unknown",
            "actor_role": actor.role if actor else None,
            "action": action,
            "icon": ACTION_ICONS.get(action, "📌"),
            "color": ACTION_COLORS.get(action, "#475569"),
            "entity_type": "report",
            "entity_id": log.weekly_report_id,
            "detail": detail,
            "source": "approval"
        })

    # Sort all combined entries by date
    audit_entries.sort(key=lambda x: x["created_at"] or "", reverse=True)

    # Paginate
    total = len(audit_entries)
    start = (page - 1) * page_size
    paginated = audit_entries[start:start + page_size]

    # Stats
    action_counts = {}
    for e in audit_entries:
        action_counts[e["action"]] = action_counts.get(e["action"], 0) + 1

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, -(-total // page_size)),
        "items": paginated,
        "stats": {
            "total_actions": total,
            "top_actions": sorted(action_counts.items(), key=lambda x: -x[1])[:5]
        }
    }

@router.get("/summary")
def get_audit_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    today = date.today()
    week_ago = today - timedelta(days=7)

    total_approvals = db.query(ApprovalLog).count()
    approvals_this_week = db.query(ApprovalLog).filter(ApprovalLog.created_at >= week_ago).count()
    total_audit = db.query(AuditLog).count()
    recent_audit = db.query(AuditLog).filter(AuditLog.created_at >= week_ago).count()

    return {
        "total_actions": total_approvals + total_audit,
        "this_week": approvals_this_week + recent_audit,
        "total_approvals": total_approvals,
        "total_audit_logs": total_audit,
    }
