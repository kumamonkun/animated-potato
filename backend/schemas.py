from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

class UserCreate(BaseModel):
    staff_no: str
    full_name: str
    email: str
    phone: Optional[str] = None
    department_id: Optional[str] = None
    role: Optional[str] = "staff"
    password: str

class UserOut(BaseModel):
    id: str
    staff_no: str
    full_name: str
    email: str
    role: str
    status: str
    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

class ReportItemCreate(BaseModel):
    category: str
    activity_title: str
    description: Optional[str] = None
    hours: float
    quantity: Optional[int] = 1

class WeeklyReportCreate(BaseModel):
    week_start: date
    week_end: date
    challenges: Optional[str] = None
    achievements: Optional[str] = None
    next_week_plan: Optional[str] = None
    items: List[ReportItemCreate]

class WeeklyReportOut(BaseModel):
    id: str
    week_start: date
    week_end: date
    status: str
    total_hours: float
    submitted_at: Optional[datetime] = None
    challenges: Optional[str] = None
    achievements: Optional[str] = None
    next_week_plan: Optional[str] = None
    class Config:
        from_attributes = True

class ApprovalAction(BaseModel):
    action: str
    comment: Optional[str] = None
