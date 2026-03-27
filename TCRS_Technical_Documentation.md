# TCRS — Triumphant College Reporting System

# TECHNICAL SYSTEM DOCUMENTATION

# Version 1.2 | Updated: 2026 | Institution: Triumphant College

# ============================================================================

---

# CHANGELOG

## Version 1.2 (Latest)

- Added refresh token system + token rotation
- Added React ErrorBoundary on all routes
- Added frontend form validation (WeeklyReportForm)
- Added offline draft auto-save (localStorage, 30s interval)
- Fixed SECRET_KEY — now cryptographically secure 256-bit key
- CORS now reads ALLOWED_ORIGINS from .env
- Added .gitignore (excludes .env, venv, node_modules, dist)
- Added role-based profile pages (staff/hod/hr/admin)
- Added /auth/refresh and /auth/logout endpoints
- Axios interceptor auto-refreshes expired tokens silently

## Version 1.1

- Mobile responsive layout (hamburger, tablet icon sidebar)
- Pagination on My Reports, User Management, HR Dashboard
- Audit Trail system (combined AuditLog + ApprovalLog)
- Role-based report templates with auto-load
- Email notification system (6 types, SMTP)
- Deadline enforcement with countdown banner

## Version 1.0

- Initial full-stack build
- Auth, reports, approvals, dashboards, KPI, exports

---

# TABLE OF CONTENTS

1. System Overview
2. Technology Stack
3. Project Structure
4. Database Design
5. Backend API Reference
6. Frontend Pages & Components
7. Authentication & Security
8. Role-Based Access Control
9. Email Notification System
10. PDF & Excel Export System
11. KPI Engine
12. Deadline Management
13. Audit Trail System
14. Report Template Engine
15. Mobile Responsive Architecture
16. Frontend Validation System
17. Offline Draft System
18. Deployment Guide

---

# 1. SYSTEM OVERVIEW

The Triumphant College Reporting System (TCRS) is a full-stack web application
designed to automate and digitize staff weekly reporting, HOD approvals, monthly
compilations, KPI tracking, and institutional analytics.

## Purpose

- Replace manual paper-based weekly reporting with a digital workflow
- Enforce accountability through deadline tracking and compliance monitoring
- Provide leadership with real-time dashboards and exportable reports
- Maintain a complete audit trail of all system actions

## Core Workflow

1. Staff submit weekly activity reports every Friday by 5PM
2. HOD reviews submitted reports and approves, rejects, or requests changes
3. System compiles approved weekly reports into monthly summaries
4. HR/Admin views dashboards, exports reports, and manages the system

## User Roles

- STAFF : Submit and track weekly reports, view KPI scores
- HOD   : Review and approve/reject department reports
- HR    : View all dashboards, export data, manage users
- ADMIN : Full system access including all configuration

---

# 2. TECHNOLOGY STACK

## Backend

- Language     : Python 3.14
- Framework    : FastAPI (async REST API)
- ORM          : SQLAlchemy 2.x
- Database     : PostgreSQL 18
- Auth         : JWT (python-jose) + PBKDF2 password hashing + Refresh tokens
- PDF Export   : ReportLab
- Excel Export : openpyxl
- Email        : Python smtplib (SMTP/TLS)
- Server       : Uvicorn (ASGI)

## Frontend

- Framework    : React 18 + Vite 8
- Routing      : React Router DOM v6
- HTTP Client  : Axios (with auto-refresh interceptor)
- Charts       : Recharts
- Styling      : Inline styles (no CSS framework dependency)
- Responsive   : Custom useMediaQuery + useLayout hooks
- Error Safety : React ErrorBoundary on every route

## Infrastructure

- Database     : PostgreSQL (local or cloud)
- File Storage : Local filesystem (attachments not yet implemented)
- Email        : Gmail SMTP or any SMTP provider

---

# 3. PROJECT STRUCTURE

```
tcrs/
├── .gitignore                   # Excludes .env, venv, node_modules, dist
├── TCRS_Technical_Documentation.md
├── TCRS_Development_Roadmap.md
│
├── backend/
│   ├── main.py                  # FastAPI app, CORS from .env, all routers
│   ├── database.py              # SQLAlchemy engine + session
│   ├── models.py                # Core ORM models
│   ├── schemas.py               # Pydantic request/response schemas
│   ├── security.py              # PBKDF2 hashing, JWT, refresh token store
│   ├── email_service.py         # HTML email templates + SMTP sender
│   ├── sitecustomize.py         # sys.path fix
│   ├── .env                     # Secrets — NOT committed to git
│   └── routers/
│       ├── auth.py              # login, register, /refresh, /logout
│       ├── reports.py           # Weekly report CRUD + submit
│       ├── approvals.py         # Approve/reject/bulk + email triggers
│       ├── dashboard.py         # Staff + HR dashboard data + charts
│       ├── monthly.py           # Monthly compilation endpoints
│       ├── admin.py             # User + department management (paginated)
│       ├── notifications.py     # In-app notification CRUD
│       ├── kpi.py               # KPI templates + scoring engine
│       ├── exports.py           # PDF (ReportLab) + XLSX (openpyxl)
│       ├── profile.py           # Profile + role stats + password reset
│       ├── deadlines.py         # Deadline config + compliance check
│       ├── templates.py         # Role-based report templates
│       ├── audit.py             # Audit trail (AuditLog + ApprovalLog)
│       └── email_router.py      # Email config + test endpoint
│
└── frontend/
    ├── src/
    │   ├── App.jsx              # All routes with ErrorBoundary wrapping
    │   ├── api.js               # Axios + JWT interceptor + auto-refresh
    │   ├── index.css            # Global resets + mobile table styles
    │   ├── pages/
    │   │   ├── Login.jsx              # Stores access + refresh tokens
    │   │   ├── ForgotPassword.jsx
    │   │   ├── StaffDashboard.jsx
    │   │   ├── MyReports.jsx          # Server-side paginated + filtered
    │   │   ├── ReportDetail.jsx
    │   │   ├── WeeklyReportForm.jsx   # Validation + offline auto-save
    │   │   ├── HODApprovalQueue.jsx
    │   │   ├── HRDashboard.jsx
    │   │   ├── MonthlyReports.jsx
    │   │   ├── UserManagement.jsx     # Server-side search + pagination
    │   │   ├── KPIDashboard.jsx
    │   │   ├── Profile.jsx            # Role-specific stats + quick actions
    │   │   ├── DeadlineSettings.jsx
    │   │   ├── EmailSettings.jsx
    │   │   ├── TemplateManagement.jsx
    │   │   └── AuditTrail.jsx
    │   ├── components/
    │   │   ├── Sidebar.jsx            # Desktop/tablet/mobile responsive
    │   │   ├── ErrorBoundary.jsx      # Catches JS crashes, shows reload UI
    │   │   ├── Pagination.jsx         # Reusable paginator with ellipsis
    │   │   ├── NotificationBell.jsx   # Bell + dropdown + unread badge
    │   │   ├── DeadlineCountdown.jsx  # Live deadline banner
    │   │   └── PageLayout.jsx         # Responsive page wrapper
    │   └── hooks/
    │       ├── useMediaQuery.js       # Live screen size detection
    │       └── useLayout.js           # marginLeft/padding/isMobile values
    └── package.json
```

---

# 4. DATABASE DESIGN

## Core Models (models.py)

### Department

| Column | Type    | Notes                     |
|--------|---------|---------------------------|
| id     | UUID PK |                           |
| name   | String  | e.g. "ICT Department"     |
| campus | String  | Optional campus name      |
| users  | Rel     | One-to-many → User        |

### User

| Column          | Type   | Notes                          |
|-----------------|--------|--------------------------------|
| id              | UUID PK|                                |
| staff_no        | String | Unique, e.g. "TC001"           |
| full_name       | String |                                |
| email           | String | Unique login credential        |
| phone           | String | Optional                       |
| department_id   | FK     | → departments.id               |
| role            | Enum   | staff / hod / hr / admin       |
| status          | String | active / inactive              |
| hashed_password | String | PBKDF2+SHA256 salt$hash format |

### WeeklyReport

| Column         | Type     | Notes                              |
|----------------|----------|------------------------------------|
| id             | UUID PK  |                                    |
| user_id        | FK       | → users.id                         |
| week_start     | Date     |                                    |
| week_end       | Date     |                                    |
| status         | Enum     | draft/submitted/approved/          |
|                |          | rejected/changes_requested         |
| total_hours    | Float    | Sum of all item hours              |
| submitted_at   | DateTime |                                    |
| approver_id    | FK       | → users.id (who actioned)          |
| challenges     | Text     |                                    |
| achievements   | Text     |                                    |
| next_week_plan | Text     |                                    |
| created_at     | DateTime | Auto                               |
| updated_at     | DateTime | Auto on update                     |

### WeeklyReportItem

| Column           | Type    | Notes                      |
|------------------|---------|----------------------------|
| id               | UUID PK |                            |
| weekly_report_id | FK      | → weekly_reports.id        |
| category         | String  | e.g. "Teaching"            |
| activity_title   | String  | e.g. "Lecture - ICT101"    |
| description      | Text    | Optional                   |
| hours            | Float   |                            |
| quantity         | Int     | Default 1                  |

### ApprovalLog

| Column           | Type     | Notes                        |
|------------------|----------|------------------------------|
| id               | UUID PK  |                              |
| weekly_report_id | FK       | → weekly_reports.id          |
| action           | String   | approved/rejected/changes_.. |
| comment          | Text     | Optional HOD feedback        |
| actor_id         | FK       | → users.id                   |
| created_at       | DateTime | Auto                         |

### Notification

| Column     | Type     | Notes                        |
|------------|----------|------------------------------|
| id         | UUID PK  |                              |
| user_id    | FK       | → users.id                   |
| title      | String   |                              |
| message    | Text     |                              |
| type       | String   | info/success/warning/error   |
| read       | Boolean  | Default False                |
| created_at | DateTime | Auto                         |

### AuditLog

| Column      | Type     | Notes                        |
|-------------|----------|------------------------------|
| id          | UUID PK  |                              |
| actor_id    | String   | Nullable (system events)     |
| actor_name  | String   |                              |
| actor_role  | String   |                              |
| action      | String   | e.g. LOGIN, SUBMIT_REPORT    |
| entity_type | String   | report/user/template/config  |
| entity_id   | String   |                              |
| detail      | Text     | Human-readable description   |
| ip_address  | String   |                              |
| created_at  | DateTime | Auto                         |

### DeadlineConfig

| Column          | Type     | Notes                    |
|-----------------|----------|--------------------------|
| id              | UUID PK  |                          |
| submission_day  | Int      | 0=Mon…6=Sun, default=4   |
| submission_hour | Int      | 0-23, default=17         |
| approval_day    | Int      | Default 0                |
| approval_hour   | Int      | Default 17               |
| active          | Boolean  | One active config only   |

### KPITemplate + KPIMetric

KPITemplate: role, month_year, active
KPIMetric: template_id, metric_name, category, weight, target_value, unit

### ReportTemplate

name, role, description, categories (JSON), default_items (JSON), is_default, active

---

# 5. BACKEND API REFERENCE

## Base URL: <http://localhost:8000>

## Auth: Bearer {access_token} in Authorization header

---

## AUTH  /auth

| Method | Endpoint        | Auth | Description                          |
|--------|-----------------|------|--------------------------------------|
| POST   | /auth/register  | No   | Create new user account              |
| POST   | /auth/login     | No   | Login → access_token + refresh_token |
| POST   | /auth/refresh   | No   | Rotate refresh token → new pair      |
| POST   | /auth/logout    | No   | Revoke refresh token                 |

### POST /auth/login — Response

{
  access_token, refresh_token, token_type, expires_in: 3600,
  user: { id, staff_no, full_name, email, role, status }
}

### POST /auth/refresh — Body

{ "refresh_token": "..." }
Returns: { access_token, refresh_token, token_type, expires_in }

### POST /auth/logout — Body

{ "refresh_token": "..." }
Returns: { "message": "Logged out successfully" }

---

## REPORTS  /reports

| Method | Endpoint                | Role  | Description                    |
|--------|-------------------------|-------|--------------------------------|
| POST   | /reports/               | All   | Create new weekly report       |
| GET    | /reports/               | All   | List own reports (paginated)   |
| GET    | /reports/{id}           | All   | Get report (basic)             |
| GET    | /reports/{id}/detail    | All   | Full report + items + logs     |
| PUT    | /reports/{id}           | Staff | Update draft/changes report    |
| PATCH  | /reports/{id}/submit    | Staff | Submit a draft report          |

### GET /reports/ — Query params

?page=1&page_size=10&status=approved
Returns: { total, page, page_size, total_pages, items: [...] }

---

## APPROVALS  /approvals

| Method | Endpoint                  | Role       | Description              |
|--------|---------------------------|------------|--------------------------|
| GET    | /approvals/pending        | HOD/HR/ADM | List submitted reports   |
| POST   | /approvals/{id}/action    | HOD/HR/ADM | Single approve/reject    |
| POST   | /approvals/bulk-action    | HOD/HR/ADM | Bulk approve/reject      |

### POST /approvals/{id}/action — Body

{ action: "approved"|"rejected"|"changes_requested", comment?: string }

### POST /approvals/bulk-action — Body

{ report_ids: [...], action: string, comment?: string }
Returns: { message, success: N, failed: N }

---

## DASHBOARD  /dashboard

| Method | Endpoint         | Role     | Description                    |
|--------|------------------|----------|--------------------------------|
| GET    | /dashboard/staff | Staff    | Personal stats + chart data    |
| GET    | /dashboard/hr    | HR/Admin | Institution-wide analytics     |

---

## MONTHLY  /monthly

| Method | Endpoint                                    | Role       | Description         |
|--------|---------------------------------------------|------------|---------------------|
| GET    | /monthly/monthly/{year}/{month}             | HOD/HR/ADM | Full compilation    |
| GET    | /monthly/monthly/{year}/{month}/staff/{uid} | Any        | Staff detail        |

---

## ADMIN  /admin

| Method | Endpoint                | Role     | Description                   |
|--------|-------------------------|----------|-------------------------------|
| GET    | /admin/users            | HR/Admin | List users (paginated+search) |
| PATCH  | /admin/users/{id}       | HR/Admin | Update role/dept/status       |
| DELETE | /admin/users/{id}       | HR/Admin | Deactivate user               |
| GET    | /admin/departments      | HR/Admin | List departments              |
| POST   | /admin/departments      | HR/Admin | Create department             |
| DELETE | /admin/departments/{id} | Admin    | Delete department             |

### GET /admin/users — Query params

?page=1&page_size=10&search=john&role=staff

## EXPORTS  /exports

| Method | Endpoint                             | Role       | Description            |
|--------|--------------------------------------|------------|------------------------|
| GET    | /exports/report/{id}                 | All        | Single report PDF      |
| GET    | /exports/monthly/{year}/{month}      | HOD/HR/ADM | Monthly PDF            |
| GET    | /exports/monthly/{year}/{month}/xlsx | HOD/HR/ADM | Monthly XLSX (3 sheets)|

## NOTIFICATIONS  /notifications

| Method | Endpoint                      | Auth | Description              |
|--------|-------------------------------|------|--------------------------|
| GET    | /notifications/               | Yes  | List user notifications  |
| GET    | /notifications/unread-count   | Yes  | Unread badge count       |
| PATCH  | /notifications/{id}/read      | Yes  | Mark one as read         |
| PATCH  | /notifications/mark-all-read  | Yes  | Mark all as read         |

## KPI  /kpi

| Method | Endpoint                        | Role     | Description              |
|--------|---------------------------------|----------|--------------------------|
| GET    | /kpi/templates                  | HR/Admin | List active templates    |
| POST   | /kpi/templates                  | HR/Admin | Create KPI template      |
| DELETE | /kpi/templates/{id}             | HR/Admin | Deactivate template      |
| GET    | /kpi/score/{uid}/{year}/{month} | Any      | Staff KPI score          |
| GET    | /kpi/dashboard                  | All      | Current month leaderboard|

## PROFILE  /profile

| Method | Endpoint                 | Auth | Description                    |
|--------|--------------------------|------|--------------------------------|
| GET    | /profile/me              | Yes  | Profile + role-specific stats  |
| PATCH  | /profile/me              | Yes  | Update name + phone            |
| POST   | /profile/change-password | Yes  | Change own password            |
| POST   | /profile/forgot-password | No   | Request reset token            |
| POST   | /profile/reset-password  | No   | Reset with token               |

### GET /profile/me Response (role-specific stats)

STAFF:  { total_reports, approved, pending, draft, total_approved_hours,
          this_week_submitted, this_week_status }
HOD:    { dept_staff_count, dept_pending_approvals, approvals_done, own_reports }
HR/ADM: { total_staff, pending_approvals, compliance_rate, total_departments }

## DEADLINES  /deadlines

| Method | Endpoint                    | Role     | Description                |
|--------|-----------------------------|----------|----------------------------|
| GET    | /deadlines/config           | All      | Get deadline + countdown   |
| PATCH  | /deadlines/config           | HR/Admin | Update deadline settings   |
| GET    | /deadlines/staff-compliance | HOD+     | Weekly compliance list     |
| GET    | /deadlines/my-status        | All      | Personal deadline status   |

## TEMPLATES  /templates

| Method | Endpoint              | Role     | Description                |
|--------|-----------------------|----------|----------------------------|
| GET    | /templates/           | All      | List templates for role    |
| GET    | /templates/my-template| All      | Best match for current role|
| POST   | /templates/           | HR/Admin | Create template            |
| PATCH  | /templates/{id}       | HR/Admin | Update template            |
| DELETE | /templates/{id}       | HR/Admin | Deactivate template        |

## AUDIT  /audit

| Method | Endpoint        | Role     | Description                      |
|--------|-----------------|----------|----------------------------------|
| GET    | /audit/         | HR/Admin | Paginated trail (merged sources) |
| GET    | /audit/summary  | HR/Admin | Quick stats (total, this week)   |

### GET /audit/ — Query params

?page=1&page_size=20&action_filter=LOGIN&actor_filter=John
&date_from=2025-01-01&date_to=2025-01-31

## EMAIL  /email

| Method | Endpoint      | Role     | Description                   |
|--------|---------------|----------|-------------------------------|
| POST   | /email/test   | HR/Admin | Send test email               |
| POST   | /email/config | HR/Admin | Returns .env snippet to apply |

---

# 6. FRONTEND PAGES & COMPONENTS

## Pages

### Login.jsx

- Stores BOTH access_token AND refresh_token in localStorage on success
- Role-based redirect after login
- "Forgot password?" link

### WeeklyReportForm.jsx  (/report/new, /report/edit/:id)

- Auto-loads role-based template on new reports
- ✅ VALIDATION: inline red borders + error messages for:
  - Week start required
  - Week end required + must be after week start
  - Each activity: title required, hours > 0 and ≤ 24
  - On submit: achievements + challenges required
- ✅ OFFLINE DRAFT: auto-saves to localStorage every 30 seconds
  - Key: tcrs_draft_{user_id}
  - On mount: checks for saved draft, shows restore banner
  - On submit/save: clears saved draft
  - Restore banner shows timestamp of saved draft

### Profile.jsx  (/profile)

- Role-specific banner: name, email, role badge, department, status
- Role-specific stat cards:
  - STAFF:  Total Reports, Approved, Total Hours, This Week status
  - HOD:    Dept Staff, Dept Pending, Approvals Done, My Reports
  - HR/ADM: Total Staff, Pending Approvals, Compliance Rate, Departments
- Edit Profile + Change Password tabs
- Account Info card
- Role-specific Quick Actions panel (links to relevant pages)

### ErrorBoundary.jsx (component, wraps all routes)

- Catches any JavaScript runtime error in child components
- Shows: friendly message, expandable error details, Reload + Back to Login buttons
- Logs error to console (production: send to monitoring service)
- Prevents full blank-screen crashes

### All other pages (unchanged from v1.1)

StaffDashboard, MyReports, ReportDetail, HODApprovalQueue, HRDashboard,
MonthlyReports, UserManagement, KPIDashboard, DeadlineSettings,
EmailSettings, TemplateManagement, AuditTrail, ForgotPassword

---

# 7. AUTHENTICATION & SECURITY

## Password Hashing

Algorithm  : PBKDF2-HMAC-SHA256
Iterations : 260,000 (NIST recommended)
Salt       : 32 random bytes (unique per password)
Format     : "{salt_hex}${hash_hex}"

## JWT Access Tokens

Library    : python-jose
Algorithm  : HS256
Payload    : { sub: user_id, role: user_role, type: "access", exp: timestamp }
Expiry     : 60 minutes (ACCESS_TOKEN_EXPIRE_MINUTES in .env)
Secret Key : 256-bit cryptographically secure random hex string

## Refresh Token System (v1.2)

Type       : Opaque token (secrets.token_urlsafe(48))
Storage    : In-memory dict on backend { token: user_id }
Expiry     : 7 days (REFRESH_TOKEN_EXPIRE_DAYS in .env)
Rotation   : Old token revoked on every use, new pair issued
Revocation : POST /auth/logout revokes the token

### Refresh Flow

1. Access token expires (60 min)
2. Axios interceptor catches 401
3. Auto-calls POST /auth/refresh with stored refresh_token
4. New access + refresh tokens stored in localStorage
5. Failed request retried automatically
6. All concurrent requests queued during refresh, replayed after

### Production Note

Current refresh token store is in-memory (lost on restart).
For production: store in PostgreSQL or Redis with expiry timestamps.

## Frontend Token Storage

- localStorage: "token" (access) + "refresh_token" (refresh)
- Axios request interceptor: attaches Bearer token to every request
- On auth failure + no refresh token: clears localStorage → /login

## CORS Configuration

- Reads ALLOWED_ORIGINS from .env (comma-separated)
- Default: <http://localhost:5173>
- To add production domain: ALLOWED_ORIGINS=<https://tcrs.college.edu,http://localhost:5173>

## .env File (complete reference)

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/tcrs_db
SECRET_KEY=<256-bit hex — generate with: python -c "import secrets; print(secrets.token_hex(32))">
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

EMAIL_ENABLED=false
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=16-char-app-password
SMTP_FROM=noreply@triumphantcollege.edu
```

---

# 8. ROLE-BASED ACCESS CONTROL (RBAC)

## Permission Matrix

| Feature                     | STAFF | HOD | HR  | ADMIN |
|-----------------------------|-------|-----|-----|-------|
| Create/submit own reports   | ✓     | ✓   | ✓   | ✓     |
| View/edit own reports       | ✓     | ✓   | ✓   | ✓     |
| View pending approvals      | ✗     | ✓   | ✓   | ✓     |
| Approve/reject reports      | ✗     | ✓   | ✓   | ✓     |
| Bulk approve/reject         | ✗     | ✓   | ✓   | ✓     |
| View HR dashboard           | ✗     | ✗   | ✓   | ✓     |
| View monthly compilations   | ✗     | ✓   | ✓   | ✓     |
| Export PDF/XLSX             | own*  | ✓   | ✓   | ✓     |
| Manage users                | ✗     | ✗   | ✓   | ✓     |
| Manage departments          | ✗     | ✗   | ✓   | ✓     |
| Delete departments          | ✗     | ✗   | ✗   | ✓     |
| Create KPI templates        | ✗     | ✗   | ✓   | ✓     |
| Configure deadlines         | ✗     | ✗   | ✓   | ✓     |
| Configure email settings    | ✗     | ✗   | ✓   | ✓     |
| Manage report templates     | ✗     | ✗   | ✓   | ✓     |
| View audit trail            | ✗     | ✗   | ✓   | ✓     |
| View staff compliance       | ✗     | ✓   | ✓   | ✓     |

*Staff can export their own individual report PDFs only

## HOD Department Filter

HODs see only reports from staff in their assigned department_id.
If HOD has no department_id set, they see all submitted reports.

---

# 9. EMAIL NOTIFICATION SYSTEM

## Configuration (.env)

```
EMAIL_ENABLED=false   ← set true to activate
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=app-password   ← Gmail App Password (not account password)
SMTP_FROM=noreply@triumphantcollege.edu
```

## Email Types

| Trigger             | Recipient   | Subject                        |
|---------------------|-------------|--------------------------------|
| User registered     | New user    | Welcome to TCRS                |
| Report submitted    | All HODs/HR | Report submitted by [name]     |
| Report approved     | Staff       | Your report has been approved  |
| Report rejected     | Staff       | Your report was rejected       |
| Changes requested   | Staff       | Changes requested on report    |
| Deadline reminder   | Staff       | Report deadline approaching    |

## Implementation Details

- All emails sent in background threads (non-blocking API)
- EMAIL_ENABLED=false → logs to terminal (safe for development)
- Branded HTML templates: college header, info table, CTA button, footer
- Gmail App Passwords required for Google accounts

---

# 10. PDF & EXCEL EXPORT

## PDF Exports (ReportLab)

### Single Report PDF (GET /exports/report/{id})

- Triumphant College branded header
- Staff info row: name, staff no, hours, status
- Activities table with category labels
- Achievements, Challenges, Next Week Plan sections

### Monthly Report PDF (GET /exports/monthly/{year}/{month})

- Institution header + month title
- Summary stats row (Reports, Staff, Compliance%, Hours)
- Staff compliance table (green=submitted, red=missing)
- Per-staff detailed weekly breakdown

## Excel Exports (openpyxl)

### Monthly XLSX (3 sheets)

- Sheet 1 "Summary": Stats, staff compliance table
- Sheet 2 "Detailed Data": Every activity line item
- Sheet 3 "Category Summary": Hours per category per staff member
- Styling: dark blue headers, alternating rows, colored status cells

---

# 11. KPI ENGINE

## Scoring Formula

1. HR creates KPI Template for a role with Metrics
2. Each Metric: metric_name, category, weight, target_value
3. System aggregates actual hours per category from approved reports
4. achievement% = min(actual / target * 100, 100) per metric
5. weighted_score = Σ(achievement * weight) / Σ(weights)
6. Grade: A≥90, B≥75, C≥60, D≥50, F<50

## Example

Role: staff | Metric: Teaching | Category: Teaching | Target: 40h | Weight: 2.0
If staff logged 35h Teaching → achievement = 35/40 * 100 = 87.5%

## Endpoints

GET /kpi/dashboard → current month leaderboard
GET /kpi/score/{uid}/{year}/{month} → individual breakdown

---

# 12. DEADLINE MANAGEMENT

## Configuration

Stored in deadline_configs table (one active record).
Default: Submit by Friday 17:00, Approve by Monday 17:00.

## Countdown Logic

1. Get current day (0=Mon)
2. Calculate days until next submission_day
3. If today == submission_day AND hour passed → next week
4. Compute hours/minutes remaining
5. is_urgent = hours_left < 24
6. is_overdue = deadline passed

## Staff Compliance Check

Queries WeeklyReport for current Mon-Sun week.
Returns submitted/missing/draft per staff member.
Marks OVERDUE if not submitted and deadline passed.

---

# 13. AUDIT TRAIL SYSTEM

## Sources (merged in GET /audit/)

1. AuditLog table: System events (logins, config changes)
2. ApprovalLog table: All approval actions (pre-existing)

## Logged Events

LOGIN, LOGIN_FAILED, REGISTER
CREATE_REPORT, UPDATE_REPORT, SUBMIT_REPORT
APPROVE_REPORT, REJECT_REPORT, CHANGES_REQUESTED, BULK_APPROVE, BULK_REJECT
CREATE_USER, UPDATE_USER, DEACTIVATE_USER
CREATE_DEPT, DELETE_DEPT
UPDATE_DEADLINE, UPDATE_EMAIL_CONFIG
CREATE_TEMPLATE, UPDATE_TEMPLATE, DELETE_TEMPLATE
EXPORT_PDF, EXPORT_XLSX
UPDATE_PROFILE, CHANGE_PASSWORD, RESET_PASSWORD

## Usage in Routers

from routers.audit import log_action
log_action(db, "ACTION", actor_id, actor_name, actor_role,
           entity_type, entity_id, detail, ip_address)

---

# 14. REPORT TEMPLATE ENGINE

## Auto-Load Flow

1. Staff opens /report/new
2. GET /templates/my-template (role-match → fallback to "all" → any)
3. categories dropdown populated from template.categories
4. Activity rows pre-filled from template.default_items
5. Template badge shown in Activities header

## Default Templates (seeded on first run)

- Lecturer Template (staff): Teaching, Curriculum Dev, Student Support,
  Research, Administration, Community Service
- Admin Staff Template (admin): Administration, Records Mgmt, Student
  Services, Finance Support, IT Support, Other
- HOD Template (hod): Teaching, Dept Management, Staff Supervision,
  Curriculum Dev, Research, Meetings, Administration

---

# 15. MOBILE RESPONSIVE ARCHITECTURE

## Breakpoints

- Desktop : > 1024px → full 240px sidebar
- Tablet  : 768-1024px → 64px icon-only sidebar with tooltips
- Mobile  : < 768px → hidden + hamburger button → slide-in drawer

## useLayout Hook

Returns: { isMobile, isTablet, marginLeft, padding, cols(), gap }
marginLeft: 0 (mobile) | 64 (tablet) | 240 (desktop)
padding: "64px 16px 24px" (mobile) | "32px" (desktop)

## Grid Responsiveness

- 4-column grids → 2-column on mobile
- 2-column side-by-side → 1-column on mobile
- Tables → horizontal scroll on mobile
- All pages use useLayout() hook

---

# 16. FRONTEND VALIDATION SYSTEM  [NEW in v1.2]

## WeeklyReportForm Validation

Validation runs before any API call.
Draft save: validates dates + items only.
Submit: additionally requires achievements + challenges.

### Validated Fields

| Field            | Rule                                        |
|------------------|---------------------------------------------|
| week_start       | Required                                    |
| week_end         | Required + must be after week_start         |
| activity_title   | Required (each row)                         |
| hours            | Required, > 0, ≤ 24 (each row)             |
| achievements     | Required on submit                          |
| challenges       | Required on submit                          |
| items            | At least 1 activity row required            |

### UI Behavior

- Red border on invalid field
- Error message below field (11px red text)
- Errors clear on field change
- All errors shown simultaneously (not one at a time)
- Scroll to first error on submit (future improvement)

---

# 17. OFFLINE DRAFT SYSTEM  [NEW in v1.2]

## How It Works

- Auto-saves every 30 seconds while user is on the new report form
- Only runs on new reports (not edits)
- Does NOT run while the form is still loading

## Storage

- Key: tcrs_draft_{user_id}
- Value: { weekStart, weekEnd, achievements, challenges, nextWeekPlan,
           items: [...], savedAt: ISO timestamp }

## Restore Banner

- On mount: checks localStorage for saved draft
- If found: shows amber banner "Unsaved draft found from [time]"
- Two options: "Restore Draft" (loads all fields) or "Discard" (clears)

## Auto-Save Indicator

- Green pill in header: "✓ Draft auto-saved HH:MM:SS"
- Updates each time a save occurs

## Clearing

- Cleared on successful draft save to server
- Cleared on successful submission
- Cleared on manual discard from banner

---

# 18. DEPLOYMENT GUIDE

## Requirements

- Python 3.10+ (tested on 3.14)
- Node.js 18+
- PostgreSQL 15+

## Backend Setup

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install fastapi uvicorn sqlalchemy psycopg2-binary python-jose[cryptography]
pip install python-dotenv reportlab openpyxl
```

## Generate Secure Secret Key

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Copy output into .env SECRET_KEY field. Never reuse across environments.

## .env File (complete)

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/tcrs_db
SECRET_KEY=<paste generated key here>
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

## Start Backend

```powershell
$env:PYTHONPATH = "C:\path\to\backend"
python -m uvicorn main:app --reload
# API:  http://localhost:8000
# Docs: http://localhost:8000/docs
```

## Frontend Setup

```powershell
cd frontend
npm install
npm run dev
# App: http://localhost:5173
```

## First Run Setup

1. Backend auto-creates all DB tables on startup
2. Register admin: POST /auth/register
3. Log in as admin
4. Create departments (User Management page)
5. Register staff accounts (or bulk import — not yet built)
6. Configure deadlines (Deadline Settings page)
7. Create report templates (Templates page)
8. Create KPI templates (KPI Dashboard page)

## Test Accounts (development)

| Name            | Email                  | Password    | Role  |
|-----------------|------------------------|-------------|-------|
| John Doe        | <john@tc.edu>            | password123 | Staff |
| Jane HOD        | <jane@tc.edu>            | password123 | HOD   |
| James Phiri     | <james.phiri@tc.edu>     | password123 | HOD   |
| Grace Banda     | <grace.banda@tc.edu>     | password123 | HR    |
| Peter Zulu      | <peter.zulu@tc.edu>      | password123 | Admin |
| Mary Mwale      | <mary.mwale@tc.edu>      | password123 | Staff |

## Production Checklist

- [ ] Replace SECRET_KEY with new generated key
- [ ] Set HTTPS (Nginx/Caddy reverse proxy)
- [ ] Remove --reload flag from uvicorn
- [ ] Update ALLOWED_ORIGINS with production domain
- [ ] Set EMAIL_ENABLED=true + real SMTP credentials
- [ ] Use managed PostgreSQL (Supabase/AWS RDS/Neon)
- [ ] Build frontend: npm run build → serve /dist via Nginx
- [ ] Use PM2 or systemd for process management
- [ ] Enable daily database backups
- [ ] Set up uptime monitoring

---

# END OF TECHNICAL DOCUMENTATION

# TCRS v1.2 | Triumphant College

# Last Updated: 2026
