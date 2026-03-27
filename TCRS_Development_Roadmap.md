# TCRS — Triumphant College Reporting System
# DEVELOPMENT ROADMAP & EXPANSION GUIDE
# Version 1.2 | Updated: 2026
# Sprint 1 COMPLETE — Starting Sprint   2
# ============================================================

---

# DOCUMENT PURPOSE

Tracks everything in TCRS that is:
- ✅ Fully complete
- ⚠️ Partially built
- ❌ Not yet started
- 🔴 Critical for production
- 🟡 High priority
- 🟢 Medium priority
- 🔵 Low / future

---

# SECTION 1: CRITICAL — PRODUCTION BLOCKERS
# ==========================================

## 1.1 SECRET_KEY ✅ DONE
Was: "supersecretkey123changethislater"
Fixed: Generated 256-bit cryptographically secure key via secrets.token_hex(32)
Added: .gitignore excludes .env from version control

## 1.2 Refresh Token System ✅ DONE
Implemented: /auth/refresh, /auth/logout endpoints
Rotation: old token revoked on every use, new pair issued
Frontend: Axios interceptor silently refreshes on 401, queues concurrent requests
Logout: refresh token revoked on logout

## 1.3 Token Storage Security ⚠️ PARTIAL
Done: Refresh token added, auto-rotation implemented
Still needed for production:
  - Move tokens to httpOnly cookies (prevents XSS)
  - Add CSRF protection if using cookies
  - Minimum: sanitize user-generated content before display

## 1.4 Frontend Input Validation ✅ DONE (WeeklyReportForm)
Implemented: inline red borders + error messages on:
  - week_start (required)
  - week_end (required, must be after start)
  - activity_title per row (required)
  - hours per row (required, > 0, ≤ 24)
  - achievements + challenges (required on submit)
Still needed:
  - Profile page: phone number format validation
  - Register form: email format, password strength meter
  - Approval comment: warn if rejecting without a comment

## 1.5 Error Boundary ✅ DONE
Implemented: ErrorBoundary.jsx wraps every route in App.jsx
Shows: friendly crash message + error details accordion
Buttons: Reload Page + Back to Login
Logs: error to console (production: wire to error tracker)

## 1.6 CORS Configuration ✅ DONE
Fixed: ALLOWED_ORIGINS now read from .env
Default: http://localhost:5173
Production: add domain to ALLOWED_ORIGINS env var, no code change needed


---

# SECTION 2: HIGH PRIORITY — FULL FUNCTIONALITY
# ===============================================

## 2.1 Offline Draft Auto-Save ✅ DONE
Implemented: auto-saves to localStorage every 30 seconds
Key: tcrs_draft_{user_id}
Restore: banner appears on page load if draft found
Clears: on successful save or submit
Indicator: green "✓ Draft auto-saved HH:MM:SS" pill in header
Still needed for full offline: PWA Service Worker (Phase 3 item)

## 2.2 Bulk User CSV Import ❌ NOT STARTED
WHAT'S NEEDED:
  - Backend: POST /admin/users/import (multipart CSV upload)
  - Parse: staff_no, full_name, email, role, department columns
  - Validate each row, skip duplicates, collect errors
  - Return: { imported: N, skipped: N, errors: [{row, reason}] }
  - Frontend: upload button in UserManagement page
  - Download CSV template button
  - Send welcome emails to imported users
EFFORT: 1-2 days

## 2.3 File / Evidence Attachments ❌ NOT STARTED
WHAT'S NEEDED:
  - Backend: POST /reports/{id}/attachments (multipart upload)
  - Backend: GET /reports/{id}/attachments
  - Backend: DELETE /attachments/{id}
  - File storage: local filesystem (dev) or S3/MinIO (production)
  - Frontend: file upload section in WeeklyReportForm
  - HOD can view attachments in ApprovalQueue card
  - PDF export includes attachment list
  - Constraints: max 5MB, PDF/JPG/PNG/DOCX only
EFFORT: 2-3 days

## 2.4 Scheduled Notification Jobs ❌ NOT STARTED
WHAT'S NEEDED:
  - Install APScheduler: pip install apscheduler
  - Register in main.py startup event
  - Thursday 8AM: remind staff who haven't started this week's report
  - Friday 2PM: remind staff who haven't submitted
  - Monday 8AM: remind HODs with pending approvals
  - 1st of month: trigger monthly compilation notification
EFFORT: 1-2 days
NOTE: Currently all notifications are event-triggered only

## 2.5 HOD Department Enforcement ⚠️ PARTIAL
Done: HOD filter exists, HODs see dept reports
Issue: If HOD has no department_id, they see ALL reports
NEEDED:
  - Admin UI: warn when saving HOD role without department_id
  - Backend: validate department_id required for role=hod
  - HOD profile shows dept staff clearly
EFFORT: 0.5 days

## 2.6 Monthly Report: Missing/Rejected Staff ⚠️ PARTIAL
Done: Shows approved reports in monthly compilation
Issue: Missing staff not shown, pending not shown
NEEDED:
  - Show ALL staff in monthly table (approved/pending/missing/rejected)
  - Compliance rate = % who submitted (not just approved)
  - Color code: green=approved, yellow=pending, red=missing
EFFORT: 1 day

## 2.7 Search on My Reports ❌ NOT STARTED
WHAT'S NEEDED:
  - Search by week date (e.g. "2025-01")
  - Date range picker (from/to)
  - Keyword search in activity titles
  - Backend: add search param to GET /reports/
EFFORT: 0.5 days


---

# SECTION 3: MEDIUM PRIORITY — IMPROVEMENTS
# ==========================================

## 3.1 Profile Photo / Avatar Upload ❌ NOT STARTED
Upload photo → show in sidebar, profile, approval queue
Fallback to initials if no photo set
Store as file or base64 in DB
EFFORT: 1 day

## 3.2 HOD Department Dashboard ❌ NOT STARTED
HODs currently only see the approval queue page
NEEDED: /hod-dashboard page showing:
  - Dept compliance this week (chart)
  - Staff list with submission status colour-coded
  - Average hours per staff
  - Trend for dept over 8 weeks
  - Top performer in dept this month
EFFORT: 2 days

## 3.3 Loading Skeleton States ❌ NOT STARTED
Replace all "Loading..." text with animated skeleton placeholders
CSS: shimmer animation using background gradient
Match skeleton layout to actual card/table structure
Makes app feel significantly faster
EFFORT: 1 day

## 3.4 KPI Score History / Trends ⚠️ PARTIAL
Done: KPI shows current month leaderboard
Missing: No historical storage of scores
NEEDED:
  - kpi_scores table (user_id, year, month, score, grade)
  - Save snapshot monthly
  - Staff profile: 6-month trend line chart
  - HR dashboard: institution average trend
EFFORT: 2 days

## 3.5 Duplicate Report Detection UX ❌ NOT STARTED
Currently: API returns 400 error, generic message shown
NEEDED: Pre-check for existing report before form submit
Show: "You already have a report for this week. Edit it instead?"
Include link to existing report
EFFORT: 0.5 days

## 3.6 Validation on Other Forms ⚠️ PARTIAL
Done: WeeklyReportForm fully validated
Still needed:
  - Profile edit: phone format validation
  - Register form: email format + password strength indicator
  - Approval comment: warning if rejecting without comment
  - User management: required fields on edit modal
EFFORT: 1 day

## 3.7 Pagination on Approval Queue ❌ NOT STARTED
Currently loads all submitted reports at once
NEEDED: paginate at 15 per page (server-side)
EFFORT: 0.5 days

## 3.8 Print-Friendly Report View ❌ NOT STARTED
Add "Print" button to ReportDetail page
CSS @media print: hide sidebar, buttons, navigation
Optimize layout for A4 paper
EFFORT: 0.5 days

## 3.9 Report Comment Thread ❌ NOT STARTED
Currently: one comment per approval action only
NEEDED: threaded comments between staff and HOD
Store in separate report_comments table
Staff can reply to HOD feedback
EFFORT: 2 days

## 3.10 Two-Factor Authentication ❌ NOT STARTED
Recommended for admin + HR accounts
Use: pyotp (TOTP — Google Authenticator compatible)
Add: totp_secret column to users table
QR code setup page in Profile
Required on login for admin/hr roles
EFFORT: 2-3 days


---

# SECTION 4: LOW PRIORITY — FUTURE PHASES
# =========================================

## 4.1 WhatsApp / SMS Notifications ❌ NOT STARTED
Africa's Talking API (Zambia / Africa-focused)
Or Twilio (international)
Deadline reminders + approval alerts via SMS
Users opt-in via profile settings
Phone number already stored in users table
EFFORT: 2 days + API account setup

## 4.2 PWA Offline Mode ❌ NOT STARTED
vite-plugin-pwa for service worker
Cache app shell + static assets
IndexedDB: store draft reports offline
Background sync: submit when connection restored
"You're offline" banner
EFFORT: 2-3 days

## 4.3 Dark Mode ❌ NOT STARTED
CSS variables for all colours
Toggle in Sidebar footer or Profile settings
Store preference in localStorage
Respect system prefers-color-scheme
EFFORT: 2-3 days

## 4.4 Multi-Language Support ❌ NOT STARTED
react-i18next library
Start with English + one local language
Date formats already localized
Language selector in Profile settings
EFFORT: 3-5 days (translation effort)

## 4.5 System Announcements ❌ NOT STARTED
Admin broadcasts system-wide messages
Shown as banner on all dashboards
Types: info, warning, maintenance
Expiry date for auto-dismiss
Per-role targeting
EFFORT: 1-2 days

## 4.6 Multi-Campus Support ❌ NOT STARTED
Campus field exists on Department but unused in filtering
NEEDED:
  - Campus admin role
  - Campus-level dashboards
  - Reports filterable by campus
  - Cross-campus comparison charts
EFFORT: 3-4 days

## 4.7 React Native Mobile App ❌ NOT STARTED
Shared business logic with web
Push notifications
Biometric login
Camera for evidence photos
EFFORT: 2-4 weeks (separate project)

## 4.8 Custom Analytics Builder ❌ NOT STARTED
HR picks dimensions + metrics
Date range comparisons
Drill-down on charts
Export charts as PNG/SVG
Scheduled summary emails to principal
EFFORT: 1-2 weeks

---

# SECTION 5: TECHNICAL DEBT
# ==========================

## 5.1 Replace sys.path Hack ⚠️ LOW RISK
routers/__init__.py uses sys.path.insert() hack
Proper fix: pyproject.toml + pip install -e .
Or relative imports throughout
IMPACT: Won't cause problems unless refactoring folder structure

## 5.2 Alembic Database Migrations ❌ NOT STARTED
Currently using create_all() — cannot handle schema changes
NEEDED:
  - alembic init alembic
  - Generate: alembic revision --autogenerate -m "description"
  - Apply: alembic upgrade head
  - Version-control all migration files
IMPACT: Critical for any column additions after go-live

## 5.3 Refresh Token in Database ⚠️ PARTIAL
Currently: in-memory dict (lost on server restart = logout all users)
Production fix: store in PostgreSQL with expiry timestamp
  - Table: refresh_tokens (token, user_id, expires_at, revoked)
  - Cleanup job: delete expired tokens daily
EFFORT: 0.5 days

## 5.4 Config via Pydantic Settings ❌ NOT STARTED
Replace scattered os.getenv() with central config.py
Use pydantic-settings for validation + type safety
  from pydantic_settings import BaseSettings
  class Settings(BaseSettings): ...
EFFORT: 0.5 days

## 5.5 Automated Tests ❌ NOT STARTED
CRITICAL for maintenance and refactoring confidence

Backend (pytest + httpx):
  - Test: login, register, create report, submit, approve
  - Test: role permissions (staff cannot access /hr)
  - Test: validation (duplicate week, invalid hours)
  - Test: JWT expiry + refresh flow

Frontend (Vitest + React Testing Library):
  - Test: login form submission
  - Test: WeeklyReportForm validation
  - Test: Pagination component

E2E (Playwright):
  - Full flow: login → create report → submit → HOD approves
EFFORT: 3-5 days

## 5.6 Structured Logging ❌ NOT STARTED
Replace print() statements with Python logging module
Log file rotation (logs/app.log, 10MB, keep 5)
Request logging: method, path, response time, status code
JSON structured logs for log aggregators
EFFORT: 0.5 days

## 5.7 Database Indexes ❌ NOT STARTED
Add indexes on frequently queried columns:
  WeeklyReport: (user_id, week_start), (status, approver_id)
  ApprovalLog: (weekly_report_id), (actor_id, created_at)
  Notification: (user_id, read)
  AuditLog: (created_at), (actor_id)
EFFORT: 0.5 days, significant performance improvement


---

# SECTION 6: PRODUCTION DEPLOYMENT CHECKLIST
# =============================================

## Security
[ ] SECRET_KEY → generate new key for production (never reuse dev key)
[ ] Set HTTPS via Nginx/Caddy reverse proxy + SSL certificate
[ ] Remove --reload from uvicorn startup command
[ ] Update ALLOWED_ORIGINS with production domain
[ ] Rate limit login endpoint (10 attempts/minute)
[ ] Move refresh tokens to PostgreSQL table (not in-memory)
[ ] Enable PostgreSQL SSL connection
[ ] Set DB user with minimal required permissions (no superuser)
[ ] Add security headers (X-Frame-Options, CSP, HSTS)

## Infrastructure
[ ] Managed PostgreSQL (Supabase / AWS RDS / Neon recommended)
[ ] Daily automated database backups with retention policy
[ ] Reverse proxy (Nginx) with SSL certificate (Let's Encrypt)
[ ] Process manager: PM2 (Node) or systemd or gunicorn + uvicorn workers
[ ] Build frontend: npm run build → serve /dist via Nginx
[ ] Configure real email SMTP credentials

## Data & Setup
[ ] Create initial admin account
[ ] Import all departments
[ ] Register all staff (or wait for bulk CSV import feature)
[ ] Configure submission deadlines
[ ] Create report templates per role
[ ] Create KPI templates
[ ] Test all 4 role logins

## Monitoring
[ ] Uptime monitoring (UptimeRobot free tier)
[ ] Error alerting (Sentry or email on 500 errors)
[ ] Database storage monitoring
[ ] Set up log aggregation

---

# SECTION 7: FEATURE COMPLETION TRACKER
# =======================================

## ✅ Fully Complete

### Core System
- User authentication (login, register, JWT + refresh tokens)
- Role-based access control (staff/hod/hr/admin)
- .gitignore + secure SECRET_KEY
- CORS from environment variable

### Reports
- Weekly report CRUD (create, read, update, delete)
- Report submission workflow
- Frontend validation (dates, hours, titles, achievements)
- Offline draft auto-save (localStorage, 30s, restore banner)
- Role-based activity templates (auto-load on new report)

### Approvals
- HOD single approval (approve/reject/changes_requested)
- Bulk approval with comments
- Department filter for HODs

### Dashboards
- Staff dashboard with charts (bar + donut)
- HR dashboard with analytics (area + donut + bar charts)
- Role-specific profile pages (stats + quick actions)

### Data Management
- My Reports (paginated, status filtered)
- Report Detail view (items + approval logs + download)
- HOD Approval Queue
- Monthly compilation (view + download)
- User management (paginated + search + edit)
- Department management (CRUD)

### Exports
- PDF: individual report
- PDF: monthly report
- Excel: monthly (3-sheet XLSX)

### Notifications
- In-app notifications (bell, unread count, mark read)
- Email notifications (6 types, SMTP, background threads)
- Email settings page (SMTP config + test)

### KPI
- KPI templates + scoring engine (weighted, graded A-F)
- KPI leaderboard dashboard

### System
- Audit trail (timeline, merged AuditLog + ApprovalLog, filters)
- Deadline configuration + countdown banner
- Weekly staff compliance tracker
- React ErrorBoundary on all routes
- Pagination (My Reports, User Management, HR table)
- Mobile responsive (hamburger, tablet collapse, responsive grids)

---

## ⚠️ Partially Built

| Feature                    | What's Done                    | What's Missing                      |
|----------------------------|--------------------------------|-------------------------------------|
| Token security             | Refresh tokens + rotation      | httpOnly cookies, CSRF protection   |
| Offline support            | localStorage auto-save         | PWA service worker                  |
| HOD department enforcement | Filter exists                  | Validation if no dept_id set        |
| Monthly report accuracy    | Shows approved reports         | Missing/pending staff not shown     |
| KPI trends                 | Current month only             | Historical storage + trend charts   |
| Form validation            | WeeklyReportForm complete      | Profile, Register, Approval comment |
| Refresh token storage      | In-memory (works now)          | Needs DB storage for production     |

---

## ❌ Not Yet Started

| Priority | Feature                    | Effort   |
|----------|----------------------------|----------|
| 🟡 HIGH  | Bulk user CSV import       | 2 days   |
| 🟡 HIGH  | File attachments on reports| 3 days   |
| 🟡 HIGH  | Scheduled reminder jobs    | 2 days   |
| 🟡 HIGH  | HOD dept dashboard         | 2 days   |
| 🟡 HIGH  | My Reports search/filter   | 0.5 days |
| 🟢 MED   | Loading skeleton states    | 1 day    |
| 🟢 MED   | Duplicate report UX        | 0.5 days |
| 🟢 MED   | Profile photo upload       | 1 day    |
| 🟢 MED   | KPI score history/trends   | 2 days   |
| 🟢 MED   | Approval queue pagination  | 0.5 days |
| 🟢 MED   | Print-friendly report view | 0.5 days |
| 🟢 MED   | Two-factor authentication  | 3 days   |
| 🟢 MED   | Report comment thread      | 2 days   |
| 🔵 LOW   | WhatsApp/SMS notifications | 2 days   |
| 🔵 LOW   | PWA offline mode           | 3 days   |
| 🔵 LOW   | Dark mode                  | 3 days   |
| 🔵 LOW   | Multi-campus support       | 4 days   |
| 🔵 LOW   | System announcements       | 2 days   |

### Technical Debt (not yet started)
| Item                           | Effort   |
|--------------------------------|----------|
| Alembic database migrations    | 1 day    |
| Refresh tokens in DB           | 0.5 days |
| Automated tests (pytest+Vite)  | 5 days   |
| Database indexes               | 0.5 days |
| Structured logging             | 0.5 days |
| Pydantic settings config       | 0.5 days |


---

# SECTION 8: SPRINT PLAN
# ========================

## ✅ Sprint 1 — COMPLETE (Production Readiness)
1. ✅ SECRET_KEY replaced with secure key
2. ✅ Refresh token system + /auth/refresh + /auth/logout
3. ✅ Axios auto-refresh interceptor with queue
4. ✅ React ErrorBoundary on all routes
5. ✅ CORS from environment variable
6. ✅ .gitignore created
7. ✅ Frontend validation on WeeklyReportForm
8. ✅ Offline draft auto-save (localStorage, 30s, restore banner)

---

## 🔄 Sprint 2 — IN PROGRESS (Missing Core Features)
Estimated: 1-2 weeks

1. ❌ Bulk user CSV import (UserManagement page + backend endpoint)
2. ❌ File/evidence attachments on reports
3. ❌ Scheduled notification jobs (APScheduler)
4. ❌ HOD department enforcement + HOD dashboard
5. ⚠️ Monthly report: show all staff (not just approved)
6. ⚠️ Validation on Profile + Register + Approval comment
7. ❌ My Reports search by date/keyword

---

## 📋 Sprint 3 — PLANNED (Polish & UX)
Estimated: 1-2 weeks

1. Loading skeleton states (all loading pages)
2. Duplicate report detection UX
3. KPI score history storage + 6-month trend chart
4. Approval queue pagination
5. Print-friendly report view
6. Profile photo upload

---

## 📋 Sprint 4 — PLANNED (Security & Technical)
Estimated: 1-2 weeks

1. Refresh tokens stored in PostgreSQL (not in-memory)
2. Alembic database migrations setup
3. Database indexes (performance)
4. Structured logging
5. Core automated tests (pytest + Vitest)

---

## 📋 Sprint 5 — PLANNED (Advanced Features)
Estimated: 2-3 weeks

1. Two-factor authentication (admin + HR)
2. Report comment threads
3. WhatsApp/SMS notifications (Africa's Talking)
4. System-wide announcements
5. Multi-campus support

---

## 📋 Sprint 6 — FUTURE (Phase 3)
Estimated: 3-4 weeks

1. PWA offline mode + service worker
2. Dark mode
3. Custom analytics report builder
4. Multi-language support
5. React Native mobile app (separate project)

---

# END OF DEVELOPMENT ROADMAP
# TCRS v1.2 | Triumphant College
# Sprint 1: COMPLETE | Sprint 2: NEXT
# Last Updated: 2026
