from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models import User, WeeklyReport, ApprovalLog, Department
from routers.reports import get_current_user
from security import hash_password, verify_password
from datetime import date, timedelta
import uuid, os

router = APIRouter()

reset_tokens = {}

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

class ResetRequestBody(BaseModel):
    email: str

class ResetConfirmBody(BaseModel):
    token: str
    new_password: str

class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None

@router.get("/me")
def get_profile(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    dept = db.query(Department).filter(Department.id == current_user.department_id).first() if current_user.department_id else None

    base = {
        "id": current_user.id,
        "staff_no": current_user.staff_no,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "phone": current_user.phone,
        "role": current_user.role,
        "status": current_user.status,
        "department_id": current_user.department_id,
        "department_name": dept.name if dept else None,
        "department_campus": dept.campus if dept else None,
    }

    # ── Role-specific stats ──
    today = date.today()
    week_start = today - timedelta(days=today.weekday())

    if current_user.role == "staff":
        reports = db.query(WeeklyReport).filter(WeeklyReport.user_id == current_user.id).all()
        approved = [r for r in reports if r.status == "approved"]
        pending = [r for r in reports if r.status == "submitted"]
        draft = [r for r in reports if r.status == "draft"]
        changes = [r for r in reports if r.status == "changes_requested"]
        rejected = [r for r in reports if r.status == "rejected"]
        this_week = db.query(WeeklyReport).filter(
            WeeklyReport.user_id == current_user.id,
            WeeklyReport.week_start >= week_start
        ).first()
        total_hours = sum(r.total_hours or 0 for r in approved)
        base["stats"] = {
            "total_reports": len(reports),
            "approved": len(approved),
            "pending": len(pending),
            "draft": len(draft),
            "changes_requested": len(changes),
            "rejected": len(rejected),
            "total_approved_hours": round(total_hours, 1),
            "this_week_submitted": this_week is not None and this_week.submitted_at is not None,
            "this_week_status": this_week.status if this_week else "missing",
        }

    elif current_user.role == "hod":
        # Get dept staff
        dept_staff = []
        if current_user.department_id:
            dept_staff = db.query(User).filter(
                User.department_id == current_user.department_id,
                User.role == "staff",
                User.status == "active"
            ).all()
        pending_approvals = db.query(WeeklyReport).filter(WeeklyReport.status == "submitted").count()
        dept_pending = 0
        if dept_staff:
            staff_ids = [u.id for u in dept_staff]
            dept_pending = db.query(WeeklyReport).filter(
                WeeklyReport.user_id.in_(staff_ids),
                WeeklyReport.status == "submitted"
            ).count()
        # HOD's own reports
        own_reports = db.query(WeeklyReport).filter(WeeklyReport.user_id == current_user.id).count()
        approvals_done = db.query(ApprovalLog).filter(ApprovalLog.actor_id == current_user.id).count()
        base["stats"] = {
            "dept_staff_count": len(dept_staff),
            "dept_pending_approvals": dept_pending,
            "total_pending_approvals": pending_approvals,
            "approvals_done": approvals_done,
            "own_reports": own_reports,
        }

    elif current_user.role in ["hr", "admin"]:
        total_staff = db.query(User).filter(User.role == "staff", User.status == "active").count()
        total_users = db.query(User).filter(User.status == "active").count()
        total_reports = db.query(WeeklyReport).count()
        approved_reports = db.query(WeeklyReport).filter(WeeklyReport.status == "approved").count()
        pending_approvals = db.query(WeeklyReport).filter(WeeklyReport.status == "submitted").count()
        total_depts = db.query(Department).count()
        compliance = round(approved_reports / total_reports * 100, 1) if total_reports > 0 else 0
        base["stats"] = {
            "total_staff": total_staff,
            "total_users": total_users,
            "total_reports": total_reports,
            "approved_reports": approved_reports,
            "pending_approvals": pending_approvals,
            "total_departments": total_depts,
            "compliance_rate": compliance,
        }

    return base

@router.patch("/me")
def update_profile(data: UpdateProfileRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if data.full_name: current_user.full_name = data.full_name
    if data.phone is not None: current_user.phone = data.phone
    db.commit()
    db.refresh(current_user)
    return {
        "id": current_user.id, "staff_no": current_user.staff_no,
        "full_name": current_user.full_name, "email": current_user.email,
        "phone": current_user.phone, "role": current_user.role, "status": current_user.status
    }

@router.post("/change-password")
def change_password(data: ChangePasswordRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    current_user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"message": "Password changed successfully"}

@router.post("/forgot-password")
def forgot_password(data: ResetRequestBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        return {"message": "If that email exists, a reset token has been generated", "token": None}
    token = str(uuid.uuid4())
    reset_tokens[token] = user.id
    return {"message": "Reset token generated.", "token": token, "note": "Copy this token and use it in the reset form"}

@router.post("/reset-password")
def reset_password(data: ResetConfirmBody, db: Session = Depends(get_db)):
    user_id = reset_tokens.get(data.token)
    if not user_id:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    del reset_tokens[data.token]
    return {"message": "Password reset successfully. You can now log in."}
