import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SMTP_FROM = os.getenv("SMTP_FROM", "noreply@triumphantcollege.edu")
EMAIL_ENABLED = os.getenv("EMAIL_ENABLED", "false").lower() == "true"
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")


def frontend_url(path: str = "/") -> str:
    normalized = f"/{path.lstrip('/')}" if path else ""
    return f"{FRONTEND_URL}{normalized}"


def send_email(to_email: str, subject: str, html_body: str) -> bool:
    """Send an HTML email. Returns True on success, False on failure."""
    if not EMAIL_ENABLED:
        print(f"[EMAIL DISABLED] Would send to {to_email}: {subject}")
        return False
    if not SMTP_USER or not SMTP_PASS:
        print("[EMAIL] SMTP credentials not configured")
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"Triumphant College TCRS <{SMTP_FROM}>"
        msg["To"] = to_email
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(SMTP_FROM, to_email, msg.as_string())
        print(f"[EMAIL] Sent to {to_email}: {subject}")
        return True
    except Exception as exc:
        print(f"[EMAIL ERROR] {exc}")
        return False


def _base(content: str) -> str:
    return f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: 'Segoe UI', Arial, sans-serif; background: #f1f5f9; margin: 0; padding: 0; }}
    .wrapper {{ max-width: 580px; margin: 32px auto; }}
    .header {{ background: linear-gradient(135deg,#1e3a5f,#2d6a9f); border-radius: 14px 14px 0 0; padding: 28px 32px; text-align: center; }}
    .header h1 {{ color: white; margin: 0; font-size: 20px; }}
    .header p {{ color: rgba(255,255,255,0.7); margin: 6px 0 0; font-size: 13px; }}
    .body {{ background: white; padding: 32px; border-left: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; }}
    .footer {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 0 0 14px 14px; padding: 16px 32px; text-align: center; font-size: 11px; color: #94a3b8; }}
    .btn {{ display: inline-block; background: linear-gradient(135deg,#1e3a5f,#2d6a9f); color: white; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; margin-top: 20px; }}
    .badge {{ display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }}
    .badge-green  {{ background: #dcfce7; color: #16a34a; }}
    .badge-red    {{ background: #fee2e2; color: #dc2626; }}
    .badge-orange {{ background: #ffedd5; color: #c2410c; }}
    .badge-blue   {{ background: #eff6ff; color: #1d4ed8; }}
    .info-row {{ display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 13px; }}
    .info-label {{ color: #64748b; }}
    .info-val   {{ color: #1e293b; font-weight: 600; }}
    h2 {{ color: #1e293b; font-size: 17px; margin: 0 0 16px; }}
    p  {{ color: #475569; font-size: 14px; line-height: 1.7; margin: 0 0 12px; }}
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>Triumphant College</h1>
      <p>Reporting System - TCRS</p>
    </div>
    <div class="body">{content}</div>
    <div class="footer">
      This email was sent by the TCRS automated notification system.<br>
      Triumphant College &nbsp;|&nbsp; Do not reply to this email.
    </div>
  </div>
</body>
</html>"""


def email_report_approved(
    to_email: str,
    staff_name: str,
    week_start: str,
    week_end: str,
    approver: str,
    comment: str = "",
):
    content = f"""
    <h2>Your report has been approved</h2>
    <p>Hi <strong>{staff_name}</strong>,</p>
    <p>Your weekly report has been reviewed and <span class="badge badge-green">Approved</span>.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Week Period</span><span class="info-val">{week_start} to {week_end}</span></div>
      <div class="info-row"><span class="info-label">Reviewed by</span><span class="info-val">{approver}</span></div>
      {"<div class='info-row'><span class='info-label'>Comment</span><span class='info-val'>" + comment + "</span></div>" if comment else ""}
    </div>
    <p>Great work! Keep up the consistent reporting.</p>
    <a href="{frontend_url('/reports')}" class="btn">View My Reports</a>"""
    send_email(to_email, "Report Approved - TCRS", _base(content))


def email_report_rejected(
    to_email: str,
    staff_name: str,
    week_start: str,
    week_end: str,
    approver: str,
    comment: str = "",
):
    content = f"""
    <h2>Your report has been rejected</h2>
    <p>Hi <strong>{staff_name}</strong>,</p>
    <p>Your weekly report has been reviewed and <span class="badge badge-red">Rejected</span>.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Week Period</span><span class="info-val">{week_start} to {week_end}</span></div>
      <div class="info-row"><span class="info-label">Reviewed by</span><span class="info-val">{approver}</span></div>
      {"<div class='info-row'><span class='info-label'>Reason</span><span class='info-val'>" + comment + "</span></div>" if comment else ""}
    </div>
    <p>Please contact your HOD for clarification if needed.</p>
    <a href="{frontend_url('/reports')}" class="btn">View My Reports</a>"""
    send_email(to_email, "Report Rejected - TCRS", _base(content))


def email_report_changes_requested(
    to_email: str,
    staff_name: str,
    week_start: str,
    week_end: str,
    approver: str,
    comment: str = "",
):
    content = f"""
    <h2>Changes requested on your report</h2>
    <p>Hi <strong>{staff_name}</strong>,</p>
    <p>Your HOD has requested changes on your weekly report. <span class="badge badge-orange">Changes Requested</span>.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Week Period</span><span class="info-val">{week_start} to {week_end}</span></div>
      <div class="info-row"><span class="info-label">Requested by</span><span class="info-val">{approver}</span></div>
      {"<div class='info-row'><span class='info-label'>Feedback</span><span class='info-val'>" + comment + "</span></div>" if comment else ""}
    </div>
    <p>Please update your report and resubmit as soon as possible.</p>
    <a href="{frontend_url('/reports')}" class="btn">Edit My Report</a>"""
    send_email(to_email, "Changes Requested - TCRS", _base(content))


def email_report_submitted(
    to_email: str,
    hod_name: str,
    staff_name: str,
    week_start: str,
    week_end: str,
    total_hours: float,
):
    content = f"""
    <h2>New report awaiting your approval</h2>
    <p>Hi <strong>{hod_name}</strong>,</p>
    <p>A new weekly report has been submitted and is awaiting your review. <span class="badge badge-blue">Submitted</span>.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Staff Member</span><span class="info-val">{staff_name}</span></div>
      <div class="info-row"><span class="info-label">Week Period</span><span class="info-val">{week_start} to {week_end}</span></div>
      <div class="info-row"><span class="info-label">Total Hours</span><span class="info-val">{total_hours}h</span></div>
    </div>
    <p>Please review and approve or provide feedback at your earliest convenience.</p>
    <a href="{frontend_url('/approvals')}" class="btn">Review Report</a>"""
    send_email(to_email, f"Report Submitted by {staff_name} - TCRS", _base(content))


def email_deadline_reminder(
    to_email: str,
    staff_name: str,
    week_start: str,
    week_end: str,
    deadline_label: str,
    hours_left: int,
):
    urgency = "URGENT: " if hours_left < 4 else ""
    content = f"""
    <h2>{urgency}Report deadline approaching</h2>
    <p>Hi <strong>{staff_name}</strong>,</p>
    <p>This is a reminder that your weekly report is due soon.</p>
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Week Period</span><span class="info-val">{week_start} to {week_end}</span></div>
      <div class="info-row"><span class="info-label">Deadline</span><span class="info-val">{deadline_label}</span></div>
      <div class="info-row"><span class="info-label">Time Remaining</span><span class="info-val" style="color:#c2410c;">{hours_left} hours</span></div>
    </div>
    <p>Please submit your report before the deadline to avoid being marked as non-compliant.</p>
    <a href="{frontend_url('/report/new')}" class="btn">Submit Report Now</a>"""
    send_email(to_email, f"{urgency}Report Deadline Reminder - TCRS", _base(content))


def email_welcome(
    to_email: str,
    full_name: str,
    staff_no: str,
    role: str,
    temp_password: str = "",
):
    content = f"""
    <h2>Welcome to TCRS</h2>
    <p>Hi <strong>{full_name}</strong>,</p>
    <p>Your account has been created on the Triumphant College Reporting System.</p>
    <div style="background:#f8fafc;border-radius:10px;padding:16px;margin:16px 0;">
      <div class="info-row"><span class="info-label">Email</span><span class="info-val">{to_email}</span></div>
      <div class="info-row"><span class="info-label">Staff No</span><span class="info-val">{staff_no}</span></div>
      <div class="info-row"><span class="info-label">Role</span><span class="info-val">{role.upper()}</span></div>
      {"<div class='info-row'><span class='info-label'>Temporary Password</span><span class='info-val'>" + temp_password + "</span></div>" if temp_password else ""}
    </div>
    <p>You can log in using your email address. Please change your password after your first login.</p>
    <a href="{frontend_url('/login')}" class="btn">Login to TCRS</a>"""
    send_email(to_email, "Welcome to TCRS - Triumphant College", _base(content))
