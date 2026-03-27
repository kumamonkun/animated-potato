# TCRS — Triumphant College Reporting System

A full-stack web application that digitalizes and automates staff weekly reporting, HOD approvals, monthly compilations, KPI tracking, and institutional analytics at Triumphant College.

---

## ✨ Features

- **Weekly Report Submission** — Staff submit activity reports with validation and offline auto-save
- **HOD Approval Workflow** — Review, approve, reject, or request changes on submitted reports
- **Monthly Compilations** — Automatic aggregation of approved weekly reports
- **KPI Tracking** — Configurable KPI templates with weighted scoring and leaderboards
- **Role-Based Dashboards** — Tailored views for Staff, HOD, HR, and Admin roles
- **PDF & Excel Exports** — Branded export for single reports and monthly summaries
- **Email Notifications** — 6 event-driven email types via SMTP
- **Audit Trail** — Complete log of all system actions
- **Deadline Enforcement** — Configurable deadlines with live countdown banners
- **Report Templates** — Role-based pre-filled templates for faster submission
- **Mobile Responsive** — Full support for desktop, tablet, and mobile layouts

---

## 🏗️ Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Backend   | Python 3.14, FastAPI, SQLAlchemy 2.x            |
| Database  | PostgreSQL 18                                   |
| Auth      | JWT (python-jose) + PBKDF2 + Refresh Tokens     |
| Exports   | ReportLab (PDF), openpyxl (Excel)               |
| Email     | Python smtplib (SMTP/TLS)                       |
| Frontend  | React 18, Vite 8, React Router v6               |
| HTTP      | Axios with auto-refresh interceptor             |
| Charts    | Recharts                                        |
| Server    | Uvicorn (ASGI)                                  |

---

## 👥 User Roles

| Role  | Permissions                                                        |
|-------|--------------------------------------------------------------------|
| STAFF | Submit/track own weekly reports, view KPI scores                   |
| HOD   | All staff permissions + approve/reject department reports          |
| HR    | View all dashboards, export data, manage users                     |
| ADMIN | Full system access including configuration and department management|

---

## 📁 Project Structure

```
tcrs/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # ORM models
│   ├── schemas.py           # Pydantic schemas
│   ├── security.py          # JWT + password hashing
│   ├── email_service.py     # Email templates + SMTP sender
│   └── routers/
│       ├── auth.py          # Login, register, refresh, logout
│       ├── reports.py       # Weekly report CRUD
│       ├── approvals.py     # Approve/reject/bulk actions
│       ├── dashboard.py     # Staff + HR dashboard data
│       ├── monthly.py       # Monthly compilation endpoints
│       ├── admin.py         # User + department management
│       ├── kpi.py           # KPI templates + scoring engine
│       ├── exports.py       # PDF + XLSX export
│       ├── profile.py       # Profile + password management
│       ├── deadlines.py     # Deadline config + compliance
│       ├── templates.py     # Report templates
│       ├── audit.py         # Audit trail
│       └── notifications.py # In-app notifications
│
├── frontend/
│   └── src/
│       ├── App.jsx          # Routes with ErrorBoundary
│       ├── api.js           # Axios + JWT interceptor
│       ├── pages/           # All page components
│       ├── components/      # Sidebar, Pagination, Notifications, etc.
│       └── hooks/           # useMediaQuery, useLayout
│
├── requirements.txt
├── .gitignore
└── README.md
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 15+

---

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/tcrs.git
cd tcrs
```

---

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install fastapi uvicorn sqlalchemy psycopg2-binary python-jose[cryptography]
pip install python-dotenv reportlab openpyxl
```

#### Create your `.env` file inside `backend/`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/tcrs_db
SECRET_KEY=<generate with: python -c "import secrets; print(secrets.token_hex(32))">
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
ALLOWED_ORIGINS=http://localhost:5173

EMAIL_ENABLED=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@triumphantcollege.edu
```

> ⚠️ **Never commit your `.env` file.** It is already excluded in `.gitignore`.

#### Start the backend server:

```bash
# Windows
$env:PYTHONPATH = "C:\path\to\backend"

uvicorn main:app --reload
```

- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs

---

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

- App: http://localhost:5173

---

### 4. First Run Setup

1. The backend automatically creates all database tables on startup
2. Register an admin account via `POST /auth/register`
3. Log in and go to **User Management** to create departments
4. Register staff accounts
5. Configure deadlines in **Deadline Settings**
6. Create report templates in **Templates**
7. Set up KPI templates in **KPI Dashboard**

---

## 🔐 Security

- Passwords hashed with **PBKDF2-HMAC-SHA256** (260,000 iterations)
- JWT access tokens expire in **60 minutes**
- **Refresh token rotation** — tokens are revoked on every use
- CORS origins configured via `.env`
- All secrets stored in environment variables, never in code

---

## 📦 API Overview

| Module        | Base Path       | Description                            |
|---------------|-----------------|----------------------------------------|
| Auth          | `/auth`         | Login, register, token refresh, logout |
| Reports       | `/reports`      | Weekly report CRUD + submission        |
| Approvals     | `/approvals`    | Approve, reject, bulk actions          |
| Dashboard     | `/dashboard`    | Staff and HR analytics                 |
| Monthly       | `/monthly`      | Monthly report compilations            |
| Admin         | `/admin`        | User and department management         |
| KPI           | `/kpi`          | KPI templates and scoring              |
| Exports       | `/exports`      | PDF and Excel downloads                |
| Notifications | `/notifications`| In-app notification management        |
| Profile       | `/profile`      | Profile updates + password reset       |
| Deadlines     | `/deadlines`    | Deadline config + compliance check     |
| Templates     | `/templates`    | Report template management             |
| Audit         | `/audit`        | System audit trail                     |

Full API reference is available in `TCRS_Technical_Documentation.md`.

---

## 🚀 Production Checklist

- [ ] Generate a new `SECRET_KEY` for production
- [ ] Set up HTTPS via Nginx or Caddy reverse proxy
- [ ] Remove `--reload` flag from Uvicorn
- [ ] Update `ALLOWED_ORIGINS` with your production domain
- [ ] Set `EMAIL_ENABLED=true` with real SMTP credentials
- [ ] Use a managed PostgreSQL service (Supabase, AWS RDS, Neon)
- [ ] Build the frontend: `npm run build` → serve `/dist` via Nginx
- [ ] Use PM2 or systemd for process management
- [ ] Enable daily database backups
- [ ] Set up uptime monitoring

---

## 📄 Documentation

- [`TCRS_Technical_Documentation.md`](./TCRS_Technical_Documentation.md) — Full system documentation (API reference, DB schema, architecture)
- [`TCRS_Development_Roadmap.md`](./TCRS_Development_Roadmap.md) — Development roadmap and planned features

---

## 🏫 Institution

Built for **Triumphant College** — Version 1.2 (2026)
