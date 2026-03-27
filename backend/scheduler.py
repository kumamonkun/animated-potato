"""
Background reminder jobs for TCRS.
Runs inside the FastAPI process using APScheduler.
"""

import logging
from datetime import date, timedelta

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

logger = logging.getLogger("tcrs.scheduler")


def get_db_session():
    """Get a raw DB session outside of a request context."""
    from database import SessionLocal

    return SessionLocal()


def remind_not_started():
    db = get_db_session()
    try:
        from email_service import frontend_url, send_email
        from models import User, WeeklyReport

        today = date.today()
        week_start = today - timedelta(days=today.weekday())
        staff = db.query(User).filter(User.role == "staff", User.status == "active").all()
        for user in staff:
            has_report = db.query(WeeklyReport).filter(
                WeeklyReport.user_id == user.id,
                WeeklyReport.week_start == week_start,
            ).first()
            if not has_report:
                logger.info("Reminding %s - no report started", user.email)
                send_email(
                    user.email,
                    "TCRS: Start Your Weekly Report",
                    f"<p>Hi {user.full_name},</p>"
                    f"<p>You have not started your weekly report yet for the week of <strong>{week_start}</strong>.</p>"
                    f"<p>The submission deadline is <strong>Friday at 5:00 PM</strong>.</p>"
                    f"<p><a href='{frontend_url('/report/new')}'>Click here to submit your report</a></p>",
                )
    except Exception as exc:
        logger.error("remind_not_started error: %s", exc)
    finally:
        db.close()


def remind_not_submitted():
    db = get_db_session()
    try:
        from email_service import frontend_url, send_email
        from models import User, WeeklyReport

        today = date.today()
        week_start = today - timedelta(days=today.weekday())
        staff = db.query(User).filter(User.role == "staff", User.status == "active").all()
        for user in staff:
            report = db.query(WeeklyReport).filter(
                WeeklyReport.user_id == user.id,
                WeeklyReport.week_start == week_start,
            ).first()
            if not report or report.status == "draft":
                logger.info("Submission reminder -> %s", user.email)
                send_email(
                    user.email,
                    "TCRS: Submit Your Report Today",
                    f"<p>Hi {user.full_name},</p>"
                    f"<p>Your weekly report for <strong>{week_start}</strong> has not been submitted yet.</p>"
                    f"<p>Today is the deadline - <strong>Friday 5:00 PM</strong>. Please submit now.</p>"
                    f"<p><a href='{frontend_url('/report/new')}'>Submit your report</a></p>",
                )
    except Exception as exc:
        logger.error("remind_not_submitted error: %s", exc)
    finally:
        db.close()


def remind_hod_approvals():
    db = get_db_session()
    try:
        from email_service import frontend_url, send_email
        from models import User, WeeklyReport

        pending = db.query(WeeklyReport).filter(WeeklyReport.status == "submitted").all()
        if not pending:
            return

        hods = db.query(User).filter(
            User.role.in_(["hod", "hr", "admin"]),
            User.status == "active",
        ).all()
        for hod in hods:
            if hod.role == "hod" and hod.department_id:
                dept_pending = [
                    report
                    for report in pending
                    if db.query(User)
                    .filter(User.id == report.user_id, User.department_id == hod.department_id)
                    .first()
                ]
                count = len(dept_pending)
            else:
                count = len(pending)

            if count > 0:
                logger.info("HOD reminder -> %s (%s pending)", hod.email, count)
                send_email(
                    hod.email,
                    f"TCRS: {count} Report(s) Awaiting Your Approval",
                    f"<p>Hi {hod.full_name},</p>"
                    f"<p>You have <strong>{count} report(s)</strong> waiting for your review.</p>"
                    f"<p><a href='{frontend_url('/approvals')}'>Go to Approval Queue</a></p>",
                )
    except Exception as exc:
        logger.error("remind_hod_approvals error: %s", exc)
    finally:
        db.close()


def notify_monthly_compiled():
    db = get_db_session()
    try:
        import calendar as cal

        from email_service import frontend_url, send_email
        from models import User

        today = date.today()
        last_month = today.replace(day=1) - timedelta(days=1)
        month_name = cal.month_name[last_month.month]
        managers = db.query(User).filter(
            User.role.in_(["hr", "admin"]),
            User.status == "active",
        ).all()
        for manager in managers:
            send_email(
                manager.email,
                f"TCRS: {month_name} Monthly Report Ready",
                f"<p>Hi {manager.full_name},</p>"
                f"<p>The monthly report for <strong>{month_name} {last_month.year}</strong> is now ready.</p>"
                f"<p><a href='{frontend_url('/monthly')}'>View Monthly Reports</a></p>",
            )
    except Exception as exc:
        logger.error("notify_monthly_compiled error: %s", exc)
    finally:
        db.close()


def start_scheduler():
    scheduler = BackgroundScheduler(timezone="Africa/Lusaka")
    scheduler.add_job(remind_not_started, CronTrigger(day_of_week="thu", hour=8, minute=0))
    scheduler.add_job(remind_not_submitted, CronTrigger(day_of_week="fri", hour=14, minute=0))
    scheduler.add_job(remind_hod_approvals, CronTrigger(day_of_week="mon", hour=8, minute=0))
    scheduler.add_job(notify_monthly_compiled, CronTrigger(day=1, hour=6, minute=0))
    scheduler.start()
    logger.info("TCRS scheduler started")
    return scheduler
