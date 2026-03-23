from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from database import get_db
from models import User
from routers.reports import get_current_user
from email_service import send_email, _base

router = APIRouter()

class TestEmailRequest(BaseModel):
    email: str

class EmailConfig(BaseModel):
    enabled: bool
    smtp_host: str
    smtp_port: int
    smtp_user: str
    smtp_pass: str
    smtp_from: str

@router.post("/test")
def send_test_email(
    data: TestEmailRequest,
    current_user: User = Depends(get_current_user)
):
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    content = f"""
    <h2>📧 TCRS Email Test</h2>
    <p>Hi <strong>{current_user.full_name}</strong>,</p>
    <p>This is a test email from the Triumphant College Reporting System.</p>
    <p>If you received this, your email configuration is working correctly! ✅</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;font-size:13px;color:#475569;">
      Sent by: {current_user.full_name}<br>
      System: TCRS Email Notification Service
    </div>"""

    success = send_email(data.email, "📧 TCRS Email Test", _base(content))
    if success:
        return {"message": f"Test email sent to {data.email}"}
    else:
        raise HTTPException(
            status_code=400,
            detail="Email could not be sent. Check that EMAIL_ENABLED=true and SMTP credentials are correct in your .env file, then restart the backend."
        )

@router.post("/config")
def update_email_config(
    data: EmailConfig,
    current_user: User = Depends(get_current_user)
):
    """Returns instructions — actual config must be set in .env and server restarted."""
    if current_user.role not in ["hr", "admin"]:
        raise HTTPException(status_code=403, detail="Access denied")

    # Build the .env snippet
    env_content = f"""EMAIL_ENABLED={'true' if data.enabled else 'false'}
SMTP_HOST={data.smtp_host}
SMTP_PORT={data.smtp_port}
SMTP_USER={data.smtp_user}
SMTP_PASS={data.smtp_pass}
SMTP_FROM={data.smtp_from}"""

    return {
        "message": "Settings saved. Update your .env file with the values below and restart the backend.",
        "env_snippet": env_content
    }
