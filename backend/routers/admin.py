from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from database import get_db
from models import User, Department
from routers.reports import get_current_user
from security import hash_password
import csv, io, threading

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

# --- CSV Template Download ---
@router.get("/users/csv-template")
def download_csv_template(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["staff_no", "full_name", "email", "phone", "role", "department_name", "password"])
    writer.writerow(["TC001", "Jane Doe", "jane@tc.edu", "+260971000001", "staff", "ICT Department", "password123"])
    writer.writerow(["TC002", "John Smith", "john@tc.edu", "+260971000002", "hod", "Science Department", "password123"])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tcrs_import_template.csv"}
    )

# --- Bulk CSV Import ---
@router.post("/users/import")
async def import_users_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a .csv file")

    content = await file.read()
    try:
        text = content.decode("utf-8-sig")  # handle BOM from Excel exports
    except UnicodeDecodeError:
        text = content.decode("latin-1")

    reader = csv.DictReader(io.StringIO(text))
    required_cols = {"staff_no", "full_name", "email", "role", "password"}
    if not required_cols.issubset(set(reader.fieldnames or [])):
        raise HTTPException(
            status_code=400,
            detail=f"CSV must have columns: {', '.join(required_cols)}. Got: {reader.fieldnames}"
        )

    # Pre-load departments for name lookup
    depts = {d.name.strip().lower(): d.id for d in db.query(Department).all()}

    imported, skipped, errors = 0, 0, []

    for i, row in enumerate(reader, start=2):  # row 1 is header
        staff_no = row.get("staff_no", "").strip()
        full_name = row.get("full_name", "").strip()
        email = row.get("email", "").strip().lower()
        phone = row.get("phone", "").strip()
        role = row.get("role", "staff").strip().lower()
        dept_name = row.get("department_name", "").strip()
        password = row.get("password", "").strip()

        # Validate required fields
        if not all([staff_no, full_name, email, password]):
            errors.append({"row": i, "reason": "Missing required field (staff_no, full_name, email, or password)"})
            skipped += 1
            continue

        if role not in ["staff", "hod", "hr", "admin"]:
            errors.append({"row": i, "reason": f"Invalid role '{role}'. Must be staff/hod/hr/admin"})
            skipped += 1
            continue

        # Check duplicates
        if db.query(User).filter(User.email == email).first():
            errors.append({"row": i, "reason": f"Email '{email}' already exists"})
            skipped += 1
            continue
        if db.query(User).filter(User.staff_no == staff_no).first():
            errors.append({"row": i, "reason": f"Staff no '{staff_no}' already exists"})
            skipped += 1
            continue

        # Resolve department
        dept_id = depts.get(dept_name.lower()) if dept_name else None

        user = User(
            staff_no=staff_no,
            full_name=full_name,
            email=email,
            phone=phone or None,
            role=role,
            department_id=dept_id,
            hashed_password=hash_password(password),
            status="active"
        )
        db.add(user)
        imported += 1

        # Send welcome email in background
        try:
            from email_service import email_welcome
            u_email, u_name, u_sno, u_role = email, full_name, staff_no, role
            threading.Thread(
                target=lambda: email_welcome(u_email, u_name, u_sno, u_role),
                daemon=True
            ).start()
        except Exception:
            pass

    db.commit()
    return {
        "imported": imported,
        "skipped": skipped,
        "errors": errors,
        "message": f"Import complete: {imported} added, {skipped} skipped."
    }
