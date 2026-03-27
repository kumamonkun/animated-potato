import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from database import Base, engine
from routers import admin, approvals, audit, auth, dashboard, deadlines
from routers import email_router, exports, kpi, monthly, notifications, profile
from routers import reports, templates
from routers.attachments import router as attachments_router

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
FRONTEND_INDEX = FRONTEND_DIST_DIR / "index.html"

load_dotenv(BACKEND_DIR / ".env")

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TCRS API", version="1.2.0")


def get_allowed_origins():
    configured_origins = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    origins = [origin.strip().rstrip("/") for origin in configured_origins if origin.strip()]
    frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
    if frontend_url and frontend_url not in origins:
        origins.append(frontend_url)
    return origins


app.add_middleware(
    CORSMiddleware,
    allow_origins=get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["Auth"])
app.include_router(reports.router, prefix="/reports", tags=["Reports"])
app.include_router(approvals.router, prefix="/approvals", tags=["Approvals"])
app.include_router(dashboard.router, prefix="/dashboard", tags=["Dashboard"])
app.include_router(monthly.router, prefix="/monthly", tags=["Monthly"])
app.include_router(admin.router, prefix="/admin", tags=["Admin"])
app.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
app.include_router(kpi.router, prefix="/kpi", tags=["KPI"])
app.include_router(exports.router, prefix="/exports", tags=["Exports"])
app.include_router(profile.router, prefix="/profile", tags=["Profile"])
app.include_router(deadlines.router, prefix="/deadlines", tags=["Deadlines"])
app.include_router(email_router.router, prefix="/email", tags=["Email"])
app.include_router(templates.router, prefix="/templates", tags=["Templates"])
app.include_router(audit.router, prefix="/audit", tags=["Audit"])
app.include_router(attachments_router, prefix="/reports", tags=["Attachments"])


@app.on_event("startup")
def startup_event():
    try:
        from scheduler import start_scheduler

        start_scheduler()
    except ImportError:
        print("APScheduler not installed - run: pip install apscheduler")
    except Exception as exc:
        print(f"Scheduler failed to start: {exc}")


@app.get("/health")
def health():
    return {"message": "TCRS API is running", "version": "1.2.0"}


@app.get("/", include_in_schema=False)
def root():
    if FRONTEND_INDEX.exists():
        return FileResponse(FRONTEND_INDEX)
    return {"message": "TCRS API is running", "version": "1.2.0"}


if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        requested_path = (FRONTEND_DIST_DIR / full_path).resolve()
        try:
            requested_path.relative_to(FRONTEND_DIST_DIR.resolve())
        except ValueError:
            return FileResponse(FRONTEND_INDEX)

        if full_path and requested_path.is_file():
            return FileResponse(requested_path)

        return FileResponse(FRONTEND_INDEX)
