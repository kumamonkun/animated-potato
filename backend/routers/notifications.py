from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Text
from pydantic import BaseModel
from typing import Optional, List
from database import get_db, Base
from models import User
from routers.reports import get_current_user
from sqlalchemy.sql import func
import uuid

# --- Notification Model ---
def gen_uuid():
    return str(uuid.uuid4())

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String, default="info")  # info, success, warning, error
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

router = APIRouter()

@router.get("/")
def get_notifications(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    notes = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(Notification.created_at.desc()).limit(30).all()
    return [
        {
            "id": n.id, "title": n.title, "message": n.message,
            "type": n.type, "read": n.read,
            "created_at": n.created_at.isoformat() if n.created_at else None
        } for n in notes
    ]

@router.get("/unread-count")
def get_unread_count(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    count = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).count()
    return {"count": count}

@router.patch("/{notification_id}/read")
def mark_read(notification_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    note = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Not found")
    note.read = True
    db.commit()
    return {"message": "Marked as read"}

@router.patch("/mark-all-read")
def mark_all_read(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.read == False
    ).update({"read": True})
    db.commit()
    return {"message": "All marked as read"}

# --- Helper to create notifications from other routers ---
def create_notification(db: Session, user_id: str, title: str, message: str, type: str = "info"):
    note = Notification(user_id=user_id, title=title, message=message, type=type)
    db.add(note)
    db.flush()
