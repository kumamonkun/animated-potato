from sqlalchemy import Column, String, Float, Enum, ForeignKey, DateTime, Date, Text, Integer, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import uuid

def gen_uuid():
    return str(uuid.uuid4())

class Department(Base):
    __tablename__ = "departments"
    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    campus = Column(String)
    users = relationship("User", back_populates="department")

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=gen_uuid)
    staff_no = Column(String, unique=True, nullable=False)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    phone = Column(String)
    department_id = Column(String, ForeignKey("departments.id"))
    role = Column(Enum("staff","hod","hr","admin", name="user_roles"), default="staff")
    status = Column(String, default="active")
    hashed_password = Column(String, nullable=False)
    department = relationship("Department", back_populates="users")
    reports = relationship("WeeklyReport", back_populates="author", foreign_keys="WeeklyReport.user_id")

class WeeklyReport(Base):
    __tablename__ = "weekly_reports"
    id = Column(String, primary_key=True, default=gen_uuid)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    week_start = Column(Date, nullable=False)
    week_end = Column(Date, nullable=False)
    status = Column(Enum("draft","submitted","approved","rejected","changes_requested", name="report_status"), default="draft")
    total_hours = Column(Float, default=0)
    submitted_at = Column(DateTime)
    approver_id = Column(String, ForeignKey("users.id"))
    challenges = Column(Text)
    achievements = Column(Text)
    next_week_plan = Column(Text)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())
    author = relationship("User", back_populates="reports", foreign_keys=[user_id])
    items = relationship("WeeklyReportItem", back_populates="report")
    approval_logs = relationship("ApprovalLog", back_populates="report")
    attachments = relationship("Attachment", back_populates="report", cascade="all, delete-orphan")

class WeeklyReportItem(Base):
    __tablename__ = "weekly_report_items"
    id = Column(String, primary_key=True, default=gen_uuid)
    weekly_report_id = Column(String, ForeignKey("weekly_reports.id"), nullable=False)
    category = Column(String)
    activity_title = Column(String)
    description = Column(Text)
    hours = Column(Float)
    quantity = Column(Integer)
    report = relationship("WeeklyReport", back_populates="items")

class ApprovalLog(Base):
    __tablename__ = "approval_logs"
    id = Column(String, primary_key=True, default=gen_uuid)
    weekly_report_id = Column(String, ForeignKey("weekly_reports.id"), nullable=False)
    action = Column(String)
    comment = Column(Text)
    actor_id = Column(String, ForeignKey("users.id"))
    created_at = Column(DateTime, server_default=func.now())
    report = relationship("WeeklyReport", back_populates="approval_logs")

class Attachment(Base):
    __tablename__ = "attachments"
    id = Column(String, primary_key=True, default=gen_uuid)
    weekly_report_id = Column(String, ForeignKey("weekly_reports.id"), nullable=False)
    filename = Column(String, nullable=False)       # original filename shown to user
    stored_name = Column(String, nullable=False)    # UUID filename on disk
    file_type = Column(String)                      # mime type
    file_size = Column(Integer)                     # bytes
    uploaded_at = Column(DateTime, server_default=func.now())
    report = relationship("WeeklyReport", back_populates="attachments")
