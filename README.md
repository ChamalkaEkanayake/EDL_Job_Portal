# CEB Job & Recruitment Portal (`EDL_Job_Portal`)

A modern, enterprise web-based recruitment and job management platform designed for the **Ceylon Electricity Board (CEB)**. The portal streamlines the full public-sector recruitment lifecycle—from vacancy publication and online applications to HR preliminary scrutiny, exam/interview shortlisting, Director Board ratification, and system-wide governance.

---

## Key Features & Role Portals

### 1. Public Authentication & Route Guard (`/login`, `/register`)
- **Unified Portal Login (`LoginPage.tsx`):** Automatic role detection, quick demo sign-in buttons for all 4 roles, default landing page redirection, and live enforcement of suspended accounts and Maintenance Mode.
- **Applicant Registration (`RegisterPage.tsx`):** Candidate self-registration (`APPLICANT`) with NIC/mobile capture, live registration toggle enforcement, and automatic audit logging.
- **Role-Based Route Protection (`ProtectedRoute.tsx`):** Guards all role routes so unauthenticated or mismatched-role users are redirected appropriately.

### 2. Applicant Portal (`/applicant/*`)
- **Applicant Overview (`/applicant/dashboard`):** Live admin announcement banner, rotating CEB Recruitment Guidelines & SOR carousel, application metrics, 5-step progress tracker, and quick vacancy apply synced with HR.
- **Explore Vacancies (`/applicant/vacancies`):** Searchable directory of live HR-published vacancies with division & employment-type filters and a 3-step application modal (`Details` → `Apply` → `Confirmation`).
- **My Applications (`/applicant/applications`):** Status filter tabs across all 9 recruitment statuses, vertical audit timeline modal, early-stage withdrawal, missing-document resubmission (`Requires Further Information`), and printable exam/interview call letters.
- **My Candidate Profile (`/applicant/profile`):** Dynamic profile completeness meter, Personal Details, Education & Qualifications CRUD, Work Experience CRUD, Reusable Document Vault (enforcing Admin-configured file limits), and password settings.

### 3. HR & Recruitment Portal (`/hr/*`)
- **HR Dashboard (`/hr/dashboard`):** Live recruitment KPIs, pipeline & division charts (`Recharts`), and recent candidate activity.
- **Vacancy Management (`/hr/vacancies`):** Create, edit, publish (`DRAFT` → `PUBLISHED`), and close (`CLOSED`) CEB vacancies with audit trail and applicant notifications.
- **Review Applications (`/hr/applications`):** Preliminary Scheme of Recruitment (SOR) scrutiny, document verification, and status updates (`Eligible`, `Ineligible` with reason, `Requires Further Information`).
- **Shortlisting & Board Forwarding (`/hr/shortlist`):** Written exam & interview mark entry, merit ranking, call letter dispatch, and forwarding recommendation dockets to the Director Board.

### 4. Director Board Portal (`/director/*`)
- **Board Dashboard (`/director/dashboard`):** Live board-stage KPIs, division selection chart (`Recharts`), and merit-ranked priority dockets awaiting decision.
- **Shortlisted Applications (`/director/shortlisted`):** Searchable merit table and `DirectorEvaluationModal` displaying candidate dossiers, score breakdowns (`/200`), verified supporting documents, HR panel memos, and **Approve Appointment / Reject Candidate** actions with confirmation and remarks.
- **Approvals & Remarks (`/director/approvals`):** Final Board decision ledger, CSV export, and printable Official Board Recruitment Resolution records.

### 5. System Admin Portal (`/admin/*`)
- **Admin Console (`/admin/dashboard`):** Live system KPIs, 7-day recruitment & review activity chart (`Recharts`), role distribution breakdown, portal policy indicators, and searchable System Audit Trail with CSV export and event inspector modal.
- **User & Role Management (`/admin/users`):** Provision internal `HR`, `DIRECTOR`, and `ADMIN` accounts, edit roles & division assignments, suspend/reactivate accounts, and view the RBAC Role Permissions Matrix.
- **Department & Portal Settings (`/admin/departments`):**
  - **CEB Divisions Directory:** Add, edit, activate/deactivate divisions, and assign HR coordinators.
  - **Portal Configuration:** Configure active recruitment cycle, max upload size (`2/5/10 MB`), allowed file formats, session idle timeout, registration/alert/maintenance toggles, and global portal announcement notice.
  - **Notification & Email Templates:** Customize Email/SMS/Portal notification templates with dynamic tokens (`{{candidateName}}`, `{{referenceNo}}`, etc.) and live rendered preview.

### 6. Shared Workspace Utilities
- **TopBar Profile Dropdown (`ProfileMenu.tsx`):** Quick navigation to `My Profile`, dedicated `Calendar`, `Default app after login` preference, persistent class-based `Dark Mode` toggle, and `Logout`.
- **Recruitment Calendar (`RecruitmentCalendarPage.tsx`):** Role-aware monthly calendar (`/<role>/calendar`) displaying vacancy closing dates, scheduled written exams/interviews, and submission dates.
- **Role-Aware Notifications (`NotificationModal.tsx`):** Yellow TopBar bell with live unread badge, `Inbox` & `Tasks (Action Required)` filtering, click-to-navigate links, background scroll lock, and master `ON / OFF` + category mute preferences.

---

## Application Lifecycle (9 Statuses)

```text
Submitted
   │
   ▼
Under HR Review
   ├──► Requires Further Information ──► (Candidate re-uploads docs) ──► Under HR Review
   ├──► Ineligible
   └──► Eligible
           │
           ▼
       Shortlisted (Exam / Interview Call Letter issued)
           │
           ▼
       Forwarded to Director Board
           ├──► Approved
           └──► Rejected
```

---

## Tech Stack

### Frontend (`frontend/`)
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v3.4 (with `darkMode: 'class'`)
- **Routing:** React Router DOM v7 (`ProtectedRoute` + persistent `<Outlet />` shell in `DashboardLayout.tsx`)
- **Icons & Charts:** Lucide React, Recharts
- **HTTP Client:** Axios
- **Current Demo Persistence:** Shared `localStorage` layer (`src/utils/portalStorage.ts`) syncing live workflow state across all 4 portals while remaining backend APIs are integrated.

### Backend & Database (`backend/`)
- **Framework:** Spring Boot `3.4.11` (Java 17, Maven)
- **Security:** Spring Security + stateless JWT (`jjwt 0.12.6`) + BCrypt password hashing
- **Database:** PostgreSQL 17 (`ceb_job_portal`) + Spring Data JPA (`ddl-auto: validate`)
- **Migrations:** Flyway (`V1__init_schema.sql` — 14 core tables; `V2__seed_data.sql` — divisions, portal settings, notification templates, initial vacancies)
- **Implemented Endpoints:**
  - `GET /api/health` — Service health check
  - `POST /api/auth/login` — JWT authentication with suspended-account & maintenance-mode enforcement + audit logging
  - `POST /api/auth/register` — Candidate self-registration respecting portal toggles
  - `GET /api/auth/me` — Authenticated user profile summary

---

## Project Structure

```text
EDL_Job_Portal/
├── README.md
├── backend/
│   ├── pom.xml
│   └── src/main/
│       ├── java/lk/ceb/jobportal/
│       │   ├── CebJobPortalApplication.java
│       │   ├── config/          # DataInitializer (demo user seeding)
│       │   ├── controller/      # AuthController, HealthController
│       │   ├── dto/             # AuthDtos
│       │   ├── entity/          # UserEntity, UserRole, PortalSettingsEntity, AuditLogEntity
│       │   ├── exception/       # GlobalExceptionHandler
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, SecurityConfig
│       │   └── service/         # AuthService
│       └── resources/
│           ├── application.yml
│           └── db/migration/    # V1__init_schema.sql, V2__seed_data.sql
└── frontend/
    ├── package.json
    ├── tailwind.config.js
    └── src/
        ├── App.tsx              # Protected routes & persistent layouts
        ├── components/          # Shared UI, ProfileMenu, NotificationModal, DirectorEvaluationModal
        ├── contexts/            # AuthContext
        ├── data/                # mockRecruitmentData
        ├── pages/               # public, applicant, hr, director, admin, common (Calendar)
        ├── routes/              # ProtectedRoute
        ├── types/               # Shared TypeScript interfaces
        └── utils/               # portalStorage helpers & audit/notification dispatchers
```

---

## Getting Started

### Prerequisites
- **Node.js 18+** & **npm** (Frontend)
- **Java JDK 17+** & **Apache Maven** (Backend)
- **PostgreSQL 17** (Database)

### 1. Database Setup (PostgreSQL)
1. Create an empty PostgreSQL database named **`ceb_job_portal`** (e.g., via pgAdmin 4 or `psql`).
2. Configure your PostgreSQL password using either:
   - Environment variable: `$env:DB_PASSWORD="your_postgres_password"`, **or**
   - A git-ignored local file `backend/src/main/resources/application-local.yml`:
     ```yaml
     spring:
       datasource:
         password: your_postgres_password
     ```
*(Tables and seed data are created automatically on startup by Flyway.)*

### 2. Run Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```
Verify at `http://localhost:8080/api/health`.

### 3. Run Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Frontend Build & Lint
```bash
cd frontend
npm run build   # TypeScript check (tsc -b) + Vite production build
npm run lint    # Oxlint check
```

---

## Demo Accounts

- **Frontend UI Demo:** Use the **Quick Test Logins** on `/login` (accepts any non-empty password in local demo mode).
- **Backend Seeded Accounts (`DataInitializer`):** Password is `password123`.

| Role | Email | Default User |
|---|---|---|
| **Job Applicant** | `applicant@ceb.lk` | Chamalka Ekanayaka |
| **HR / Recruitment Staff** | `hr@ceb.lk` | Nimali Senanayake |
| **Director Board Member** | `director@ceb.lk` | Eng. Priyantha Silva |
| **System Administrator** | `admin@ceb.lk` | Chaminda Rathnayake |
