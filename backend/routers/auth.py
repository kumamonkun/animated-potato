from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from database import get_db
from models import User
from schemas import UserCreate, LoginRequest, Token, UserOut
from security import (hash_password, verify_password, create_access_token,
                      create_refresh_token, validate_refresh_token, revoke_refresh_token)
import threading

router = APIRouter()

@router.post("/register", response_model=UserOut)
def register(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.staff_no == user.staff_no).first():
        raise HTTPException(status_code=400, detail="Staff number already registered")
    new_user = User(
        staff_no=user.staff_no, full_name=user.full_name, email=user.email,
        phone=user.phone, department_id=user.department_id,
        role=user.role, hashed_password=hash_password(user.password)
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    try:
        from email_service import email_welcome
        u = new_user
        threading.Thread(target=lambda: email_welcome(u.email, u.full_name, u.staff_no, u.role), daemon=True).start()
    except Exception:
        pass
    return new_user

@router.post("/login")
def login(request: LoginRequest, req: Request = None, response: Response = None, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == request.email).first()
    if not user or not verify_password(request.password, user.hashed_password):
        try:
            from routers.audit import log_action
            log_action(db, "LOGIN_FAILED", detail=f"Failed login for {request.email}",
                       ip_address=req.client.host if req else None)
            db.commit()
        except Exception:
            pass
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.status != "active":
        raise HTTPException(status_code=403, detail="Account is inactive. Contact admin.")

    access_token  = create_access_token({"sub": user.id, "role": user.role})
    refresh_token = create_refresh_token(user.id)

    try:
        from routers.audit import log_action
        log_action(db, "LOGIN", actor_id=user.id, actor_name=user.full_name, actor_role=user.role,
                   entity_type="user", entity_id=user.id, detail=f"{user.full_name} logged in",
                   ip_address=req.client.host if req else None)
        db.commit()
    except Exception:
        pass

    return {
        "access_token":  access_token,
        "refresh_token": refresh_token,
        "token_type":    "bearer",
        "expires_in":    3600,
        "user": {
            "id": user.id, "staff_no": user.staff_no, "full_name": user.full_name,
            "email": user.email, "role": user.role, "status": user.status
        }
    }

@router.post("/refresh")
def refresh_token(body: dict, db: Session = Depends(get_db)):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(status_code=400, detail="Refresh token required")
    user_id = validate_refresh_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token. Please log in again.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or user.status != "active":
        raise HTTPException(status_code=401, detail="User not found or inactive")
    # Rotate: revoke old, issue new pair
    revoke_refresh_token(token)
    new_access  = create_access_token({"sub": user.id, "role": user.role})
    new_refresh = create_refresh_token(user.id)
    return {"access_token": new_access, "refresh_token": new_refresh, "token_type": "bearer", "expires_in": 3600}

@router.post("/logout")
def logout(body: dict):
    token = body.get("refresh_token")
    if token:
        revoke_refresh_token(token)
    return {"message": "Logged out successfully"}
