from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import Column, String, Boolean, Text
from pydantic import BaseModel
from typing import List, Optional
from database import get_db, Base
from models import User
from routers.reports import get_current_user
import uuid, json

def gen_uuid():
    return str(uuid.uuid4())

# ── Model ──
class ReportTemplate(Base):
    __tablename__ = "report_templates"
    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)       # staff, hod, hr, admin, or "all"
    description = Column(String)
    categories = Column(Text, nullable=False)   # JSON list of category names
    default_items = Column(Text)               # JSON list of {category, activity_title, hours}
    is_default = Column(Boolean, default=False)
    active = Column(Boolean, default=True)

# ── Schemas ──
class TemplateItemCreate(BaseModel):
    category: str
    activity_title: str
    hours: float = 1.0
    quantity: int = 1

class TemplateCreate(BaseModel):
    name: str
    role: str
    description: Optional[str] = None
    categories: List[str]
    default_items: Optional[List[TemplateItemCreate]] = []
    is_default: bool = False

router = APIRouter()

# ── Seed default templates ──
DEFAULT_TEMPLATES = [
    {
        "name": "Lecturer Template",
        "role": "staff",
        "description": "Standard template for lecturers with teaching-focused categories",
        "categories": ["Teaching", "Curriculum Development", "Student Support", "Research", "Administration", "Community Service"],
        "default_items": [
            {"category": "Teaching", "activity_title": "Lecture delivery", "hours": 2.0, "quantity": 1},
            {"category": "Teaching", "activity_title": "Tutorial/Lab session", "hours": 1.0, "quantity": 1},
            {"category": "Student Support", "activity_title": "Student consultation", "hours": 1.0, "quantity": 1},
        ],
        "is_default": True
    },
    {
        "name": "Admin Staff Template",
        "role": "admin",
        "description": "Template for administrative staff",
        "categories": ["Administration", "Records Management", "Student Services", "Finance Support", "IT Support", "Other"],
        "default_items": [
            {"category": "Administration", "activity_title": "Office administration", "hours": 8.0, "quantity": 1},
            {"category": "Records Management", "activity_title": "File management", "hours": 1.0, "quantity": 1},
        ],
        "is_default": True
    },
    {
        "name": "HOD Template",
        "role": "hod",
        "description": "Template for Heads of Department",
        "categories": ["Teaching", "Department Management", "Staff Supervision", "Curriculum Development", "Research", "Meetings", "Administration"],
        "default_items": [
            {"category": "Department Management", "activity_title": "Department coordination", "hours": 2.0, "quantity": 1},
            {"category": "Staff Supervision", "activity_title": "Staff supervision", "hours": 1.0, "quantity": 1},
            {"category": "Teaching", "activity_title": "Lecture delivery", "hours": 2.0, "quantity": 1},
        ],
        "is_default": True
    },
]

def seed_defaults(db: Session):
    """Seed default templates if none exist."""
    count = db.query(ReportTemplate).count()
    if count == 0:
        for t in DEFAULT_TEMPLATES:
            template = ReportTemplate(
                name=t["name"],
                role=t["role"],
                description=t["description"],
                categories=json.dumps(t["categories"]),
                default_items=json.dumps(t["default_items"]),
                is_default=t["is_default"]
            )
            db.add(template)
        db.commit()

@router.get("/")
def get_templates(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    seed_defaults(db)
    if current_user.role in ["hr", "admin"]:
        templates = db.query(ReportTemplate).filter(ReportTemplate.active == True).all()
    else:
        templates = db.query(ReportTemplate).filter(
            ReportTemplate.active == True,
            ReportTemplate.role.in_([current_user.role, "all"])
        ).all()

    return [_format(t) for t in templates]

@router.get("/my-template")
def get_my_template(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Returns the best matching template for the current user's role."""
    seed_defaults(db)
    # Try exact role match first
    template = db.query(ReportTemplate).filter(
        ReportTemplate.role == current_user.role,
        ReportTemplate.is_default == True,
        ReportTemplate.active == True
    ).first()
    # Fall back to "all" template
    if not template:
        template = db.query(ReportTemplate).filter(
            ReportTemplate.role == "all",
            ReportTemplate.active == True
        ).first()
    # Fall back to any template
    if not template:
        template = db.query(ReportTemplate).filter(ReportTemplate.active == True).first()

    if not template:
        return {
            "name": "Default Template",
            "role": current_user.role,
            "categories": ["Teaching", "Administration", "Research", "Community Service", "Other"],
            "default_items": []
        }
    return _format(template)

@router.post("/")
def create_template(
    data: TemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    # If setting as default, unset existing defaults for this role
    if data.is_default:
        db.query(ReportTemplate).filter(
            ReportTemplate.role == data.role,
            ReportTemplate.is_default == True
        ).update({"is_default": False})

    template = ReportTemplate(
        name=data.name,
        role=data.role,
        description=data.description,
        categories=json.dumps(data.categories),
        default_items=json.dumps([i.dict() for i in (data.default_items or [])]),
        is_default=data.is_default
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return _format(template)

@router.patch("/{template_id}")
def update_template(
    template_id: str,
    data: TemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    t = db.query(ReportTemplate).filter(ReportTemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")

    if data.is_default and not t.is_default:
        db.query(ReportTemplate).filter(
            ReportTemplate.role == data.role,
            ReportTemplate.is_default == True
        ).update({"is_default": False})

    t.name = data.name
    t.role = data.role
    t.description = data.description
    t.categories = json.dumps(data.categories)
    t.default_items = json.dumps([i.dict() for i in (data.default_items or [])])
    t.is_default = data.is_default
    db.commit()
    db.refresh(t)
    return _format(t)

@router.delete("/{template_id}")
def delete_template(
    template_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    t = db.query(ReportTemplate).filter(ReportTemplate.id == template_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Not found")
    t.active = False
    db.commit()
    return {"message": "Template deleted"}

def _format(t: ReportTemplate) -> dict:
    return {
        "id": t.id,
        "name": t.name,
        "role": t.role,
        "description": t.description,
        "categories": json.loads(t.categories) if t.categories else [],
        "default_items": json.loads(t.default_items) if t.default_items else [],
        "is_default": t.is_default,
        "active": t.active
    }
