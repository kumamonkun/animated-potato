from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, Float, Integer, ForeignKey, Boolean, Text
from pydantic import BaseModel
from typing import Optional, List
from database import get_db, Base
from models import User, WeeklyReport, WeeklyReportItem
from routers.reports import get_current_user
import uuid
import calendar
from datetime import date

def gen_uuid():
    return str(uuid.uuid4())

# --- KPI Models ---
class KPITemplate(Base):
    __tablename__ = "kpi_templates"
    id = Column(String, primary_key=True, default=gen_uuid)
    role = Column(String, nullable=False)
    month_year = Column(String)
    active = Column(Boolean, default=True)

class KPIMetric(Base):
    __tablename__ = "kpi_metrics"
    id = Column(String, primary_key=True, default=gen_uuid)
    template_id = Column(String, ForeignKey("kpi_templates.id"), nullable=False)
    metric_name = Column(String, nullable=False)
    category = Column(String)
    weight = Column(Float, default=1.0)
    target_value = Column(Float, default=40.0)
    unit = Column(String, default="hours")

# --- Schemas ---
class MetricCreate(BaseModel):
    metric_name: str
    category: Optional[str] = None
    weight: float = 1.0
    target_value: float = 40.0
    unit: str = "hours"

class TemplateCreate(BaseModel):
    role: str
    month_year: Optional[str] = None
    metrics: List[MetricCreate]

router = APIRouter()

@router.get("/templates")
def get_templates(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    templates = db.query(KPITemplate).filter(KPITemplate.active == True).all()
    result = []
    for t in templates:
        metrics = db.query(KPIMetric).filter(KPIMetric.template_id == t.id).all()
        result.append({
            "id": t.id, "role": t.role, "month_year": t.month_year, "active": t.active,
            "metrics": [{"id": m.id, "metric_name": m.metric_name, "category": m.category, "weight": m.weight, "target_value": m.target_value, "unit": m.unit} for m in metrics]
        })
    return result

@router.post("/templates")
def create_template(data: TemplateCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    template = KPITemplate(role=data.role, month_year=data.month_year)
    db.add(template)
    db.flush()
    for m in data.metrics:
        db.add(KPIMetric(
            template_id=template.id,
            metric_name=m.metric_name,
            category=m.category,
            weight=m.weight,
            target_value=m.target_value,
            unit=m.unit
        ))
    db.commit()
    return {"message": "Template created", "id": template.id}

@router.delete("/templates/{template_id}")
def delete_template(template_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    t = db.query(KPITemplate).filter(KPITemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Not found")
    t.active = False
    db.commit()
    return {"message": "Deleted"}

@router.get("/score/{user_id}/{year}/{month}")
def get_kpi_score(user_id: str, year: int, month: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.id != user_id and current_user.role not in ["hod", "hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Get template for this role
    template = db.query(KPITemplate).filter(KPITemplate.role == user.role, KPITemplate.active == True).first()
    if not template:
        return {"message": "No KPI template for this role", "score": None, "metrics": []}

    metrics = db.query(KPIMetric).filter(KPIMetric.template_id == template.id).all()

    # Get approved reports for this month
    first_day = date(year, month, 1)
    last_day = date(year, month, calendar.monthrange(year, month)[1])
    reports = db.query(WeeklyReport).filter(
        WeeklyReport.user_id == user_id,
        WeeklyReport.week_start >= first_day,
        WeeklyReport.week_end <= last_day,
        WeeklyReport.status == "approved"
    ).all()

    # Aggregate hours per category
    category_hours = {}
    for r in reports:
        items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
        for item in items:
            category_hours[item.category] = category_hours.get(item.category, 0) + item.hours

    # Score each metric
    total_weight = sum(m.weight for m in metrics)
    scored_metrics = []
    weighted_score = 0

    for m in metrics:
        actual = category_hours.get(m.category, 0) if m.category else sum(category_hours.values())
        achievement = min((actual / m.target_value * 100), 100) if m.target_value > 0 else 0
        weighted_score += (achievement * m.weight)
        scored_metrics.append({
            "metric_name": m.metric_name,
            "category": m.category,
            "target": m.target_value,
            "actual": round(actual, 1),
            "unit": m.unit,
            "achievement": round(achievement, 1),
            "weight": m.weight
        })

    overall_score = round(weighted_score / total_weight, 1) if total_weight > 0 else 0

    return {
        "user": user.full_name,
        "month": f"{calendar.month_name[month]} {year}",
        "overall_score": overall_score,
        "grade": "A" if overall_score >= 90 else "B" if overall_score >= 75 else "C" if overall_score >= 60 else "D" if overall_score >= 50 else "F",
        "total_reports": len(reports),
        "metrics": scored_metrics
    }

@router.get("/dashboard")
def kpi_dashboard(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    now = date.today()
    year, month = now.year, now.month
    first_day = date(year, month, 1)
    last_day = date(year, month, calendar.monthrange(year, month)[1])

    staff_users = db.query(User).filter(User.role == "staff", User.status == "active").all()
    template = db.query(KPITemplate).filter(KPITemplate.role == "staff", KPITemplate.active == True).first()

    if not template:
        return {"message": "No KPI template configured", "staff_scores": []}

    metrics = db.query(KPIMetric).filter(KPIMetric.template_id == template.id).all()
    staff_scores = []

    for user in staff_users:
        reports = db.query(WeeklyReport).filter(
            WeeklyReport.user_id == user.id,
            WeeklyReport.week_start >= first_day,
            WeeklyReport.week_end <= last_day,
            WeeklyReport.status == "approved"
        ).all()

        category_hours = {}
        for r in reports:
            items = db.query(WeeklyReportItem).filter(WeeklyReportItem.weekly_report_id == r.id).all()
            for item in items:
                category_hours[item.category] = category_hours.get(item.category, 0) + item.hours

        total_weight = sum(m.weight for m in metrics)
        weighted_score = 0
        for m in metrics:
            actual = category_hours.get(m.category, 0) if m.category else sum(category_hours.values())
            achievement = min((actual / m.target_value * 100), 100) if m.target_value > 0 else 0
            weighted_score += (achievement * m.weight)

        score = round(weighted_score / total_weight, 1) if total_weight > 0 else 0
        staff_scores.append({
            "user_id": user.id,
            "name": user.full_name,
            "staff_no": user.staff_no,
            "score": score,
            "grade": "A" if score >= 90 else "B" if score >= 75 else "C" if score >= 60 else "D" if score >= 50 else "F",
            "reports": len(reports)
        })

    staff_scores.sort(key=lambda x: x["score"], reverse=True)
    avg_score = round(sum(s["score"] for s in staff_scores) / len(staff_scores), 1) if staff_scores else 0

    return {
        "month": f"{calendar.month_name[month]} {year}",
        "average_score": avg_score,
        "staff_scores": staff_scores,
        "template": {"role": template.role, "metrics": [{"metric_name": m.metric_name, "target": m.target_value, "weight": m.weight} for m in metrics]}
    }
