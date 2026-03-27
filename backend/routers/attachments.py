import os, uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from database import get_db
from models import User, WeeklyReport, Attachment
from routers.reports import get_current_user

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_TYPES = {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "application/msword": ".doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}
MAX_SIZE_MB = 5

@router.post("/{report_id}/attachments")
async def upload_attachment(
    report_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.user_id != current_user.id and current_user.role not in ["hod","hr","admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="File type not allowed. Allowed: PDF, JPG, PNG, DOC, DOCX")

    content = await file.read()
    if len(content) > MAX_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"File too large. Max size is {MAX_SIZE_MB}MB")

    ext = ALLOWED_TYPES[file.content_type]
    stored_name = f"{uuid.uuid4()}{ext}"
    dest = os.path.join(UPLOAD_DIR, stored_name)
    with open(dest, "wb") as f:
        f.write(content)

    att = Attachment(
        weekly_report_id=report_id,
        filename=file.filename,
        stored_name=stored_name,
        file_type=file.content_type,
        file_size=len(content)
    )
    db.add(att)
    db.commit()
    db.refresh(att)
    return {
        "id": att.id,
        "filename": att.filename,
        "file_type": att.file_type,
        "file_size": att.file_size,
        "uploaded_at": att.uploaded_at.isoformat() if att.uploaded_at else None
    }

@router.get("/{report_id}/attachments")
def list_attachments(
    report_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = db.query(WeeklyReport).filter(WeeklyReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.user_id != current_user.id and current_user.role not in ["hod","hr","admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    atts = db.query(Attachment).filter(Attachment.weekly_report_id == report_id).all()
    return [
        {
            "id": a.id,
            "filename": a.filename,
            "file_type": a.file_type,
            "file_size": a.file_size,
            "uploaded_at": a.uploaded_at.isoformat() if a.uploaded_at else None
        }
        for a in atts
    ]

@router.get("/download/{attachment_id}")
def download_attachment(
    attachment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    att = db.query(Attachment).filter(Attachment.id == attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")
    report = db.query(WeeklyReport).filter(WeeklyReport.id == att.weekly_report_id).first()
    if report.user_id != current_user.id and current_user.role not in ["hod","hr","admin"]:
        raise HTTPException(status_code=403, detail="Access denied")
    path = os.path.join(UPLOAD_DIR, att.stored_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File not found on disk")
    return FileResponse(path, filename=att.filename, media_type=att.file_type)

@router.delete("/attachments/{attachment_id}")
def delete_attachment(
    attachment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    att = db.query(Attachment).filter(Attachment.id == attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")
    report = db.query(WeeklyReport).filter(WeeklyReport.id == att.weekly_report_id).first()
    if report.user_id != current_user.id and current_user.role not in ["hr","admin"]:
        raise HTTPException(status_code=403, detail="Only the owner, HR, or Admin can delete attachments")
    path = os.path.join(UPLOAD_DIR, att.stored_name)
    if os.path.exists(path):
        os.remove(path)
    db.delete(att)
    db.commit()
    return {"message": "Attachment deleted"}
