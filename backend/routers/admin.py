from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from database import get_db
from models import User, Department
from routers.reports import get_current_user

router = APIRouter()

# --- Schemas ---
class DepartmentCreate(BaseModel):
    name: str
    campus: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[str] = None
    status: Optional[str] = None
    department_id: Optional[str] = None

# --- Departments ---
@router.get("/departments")
def list_departments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    depts = db.query(Department).all()
    result = []
    for d in depts:
        staff_count = db.query(User).filter(User.department_id == d.id, User.status == "active").count()
        result.append({"id": d.id, "name": d.name, "campus": d.campus, "staff_count": staff_count})
    return result

@router.post("/departments")
def create_department(data: DepartmentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    dept = Department(name=data.name, campus=data.campus)
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept

@router.delete("/departments/{dept_id}")
def delete_department(dept_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    db.delete(dept)
    db.commit()
    return {"message": "Deleted"}

# --- Users ---
@router.get("/users")
def list_users(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    role: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    query = db.query(User)
    if search:
        query = query.filter(
            (User.full_name.ilike(f"%{search}%")) |
            (User.email.ilike(f"%{search}%")) |
            (User.staff_no.ilike(f"%{search}%"))
        )
    if role and role != "all":
        query = query.filter(User.role == role)
    query = query.order_by(User.full_name)
    total = query.count()
    users = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, -(-total // page_size)),
        "items": [
            {
                "id": u.id, "staff_no": u.staff_no, "full_name": u.full_name,
                "email": u.email, "role": u.role, "status": u.status,
                "department": u.department.name if u.department else None,
                "department_id": u.department_id
            } for u in users
        ]
    }

@router.patch("/users/{user_id}")
def update_user(user_id: str, data: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if data.full_name: user.full_name = data.full_name
    if data.role: user.role = data.role
    if data.status: user.status = data.status
    if data.department_id is not None: user.department_id = data.department_id
    db.commit()
    db.refresh(user)
    return {"message": "User updated", "user": {"id": user.id, "full_name": user.full_name, "role": user.role, "status": user.status}}

@router.delete("/users/{user_id}")
def deactivate_user(user_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.status = "inactive"
    db.commit()
    return {"message": "User deactivated"}
