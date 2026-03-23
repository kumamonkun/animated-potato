import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from database import engine, Base
from dotenv import load_dotenv
from routers import auth, reports, approvals, dashboard, monthly, admin
from routers import notifications, kpi, exports, profile, deadlines
from routers import email_router, templates, audit

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TCRS API", version="1.0.0")

# CORS — reads from .env so production domain can be added without code changes
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in ALLOWED_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,          prefix="/auth",          tags=["Auth"])
app.include_router(reports.router,       prefix="/reports",       tags=["Reports"])
app.include_router(approvals.router,     prefix="/approvals",     tags=["Approvals"])
app.include_router(dashboard.router,     prefix="/dashboard",     tags=["Dashboard"])
app.include_router(monthly.router,       prefix="/monthly",       tags=["Monthly"])
app.include_router(admin.router,         prefix="/admin",         tags=["Admin"])
app.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
app.include_router(kpi.router,           prefix="/kpi",           tags=["KPI"])
app.include_router(exports.router,       prefix="/exports",       tags=["Exports"])
app.include_router(profile.router,       prefix="/profile",       tags=["Profile"])
app.include_router(deadlines.router,     prefix="/deadlines",     tags=["Deadlines"])
app.include_router(email_router.router,  prefix="/email",         tags=["Email"])
app.include_router(templates.router,     prefix="/templates",     tags=["Templates"])
app.include_router(audit.router,         prefix="/audit",         tags=["Audit"])

@app.get("/")
def root():
    return {"message": "TCRS API is running", "version": "1.0.0"}
