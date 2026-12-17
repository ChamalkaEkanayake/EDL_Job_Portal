# EDL Job & Recruitment Portal (`EDL_Job_Portal`)

A modern, full-stack web-based recruitment and job management platform for **Electricity Distribution Lanka (EDL)**. The portal streamlines the entire public-sector recruitment lifecycle—from vacancy publication, saved jobs, interactive map profile onboarding, and helpdesk inquiries to HR scrutiny, merit shortlisting, Director Board ratification, real-time FCM push notifications, and system-wide governance backed by **Spring Boot + PostgreSQL**.

---

## Key Features & Role Portals

### 1. Public Authentication & Route Guard (`/login`, `/register`)
- **Live JWT Portal Login (`LoginPage.tsx`):** Authenticates directly against PostgreSQL (`/api/auth/login`) with BCrypt verification, role-based landing page redirection, suspended-account blocking, and live Maintenance Mode checks (`/api/portal/settings`).
- **Applicant Self-Registration (`RegisterPage.tsx`):** Registers external `APPLICANT` accounts (`/api/auth/register`), initializes their `candidate_profiles` & Document Vault slots in PostgreSQL, and enforces Admin registration toggles.
- **Role-Based Route Protection (`ProtectedRoute.tsx`):** Guards `/applicant/*`, `/hr/*`, `/director/*`, and `/admin/*` routes using authenticated JWT roles.

### 2. Applicant Portal (`/applicant/*`)
- **Applicant Overview (`/applicant/dashboard`):** Live admin announcement banner, rotating EDL Recruitment Guidelines & SOR carousel, application metrics, 5-step progress tracker, FAQ helpline card with direct link to Support Inquiries, and an **Applicant AI Assistant (`ApplicantAiAssistant.tsx`)** powered by Google Gemini with live vacancy & application context, trilingual (`EN` / `සිංහල` / `தமிழ்`) prompts, and quick-navigation portal links.
- **Explore Vacancies & Saved Jobs (`/applicant/vacancies`):**
  - Searchable directory of live `PUBLISHED` vacancies with division & employment-type filters and a 3-step application modal (`Details` → `Apply` → `Confirmation`).
  - **Bookmark / Save Job (`Saved Jobs` Tab):** Save/unsave vacancies to PostgreSQL (`saved_vacancies`), sort saved roles by urgency, highlight closing-soon postings (`0–5` days left), and trigger automatic Option A daily deadline countdown reminders (`5 → 4 → 3 → 2 → 1 → Closes Today`).
- **My Applications (`/applicant/applications`):** Status filter tabs across all 9 recruitment statuses, vertical audit timeline modal, early-stage withdrawal, missing-document resubmission (`Requires Further Information`), and printable exam/interview call letters (`printCallLetter.ts`).
- **My Candidate Profile (`/applicant/profile`):** Dynamic completeness meter, **Profile Picture Upload & Removal** (client-side `<canvas>` resize/compression synced live to the Profile Hero card & TopBar `ProfileMenu`, persisted as `TEXT` in PostgreSQL), Personal Details, Education & Work Experience CRUD, **CV Auto-Fill Qualification Import (`CvImportModal.tsx` + Apache PDFBox)** to parse PDF CVs into editable education entries & save to the vault, Reusable Document Vault (enforcing Admin upload policies), BCrypt password updates (`/api/profile/change-password`), and an interactive **Map Location Picker (`MapLocationPickerModal.tsx`)** using Leaflet + OpenStreetMap to pin and auto-fill Address, District, Province, and GPS coordinates.
- **Candidate Helpdesk & Support Inquiries (`/applicant/support` — `CandidateSupportPage.tsx`):** Submit inquiries with **category-based auto-routing** (`Vacancy Clarification`, `Document Upload Issue`, `Application Status` → **HR**; `NIC Correction`, `Technical Issue` → **System Admin**), link applications/vacancies, and track live official replies (`OPEN` / `IN_PROGRESS` / `RESOLVED`).

### 3. HR & Recruitment Portal (`/hr/*`)
- **HR Dashboard (`/hr/dashboard`):** Live recruitment KPIs, pipeline & division charts (`Recharts`), and recent candidate activity.
- **Vacancy Management (`/hr/vacancies`):** Create, edit, publish (`DRAFT` → `PUBLISHED`), and close (`CLOSED`) EDL vacancies in PostgreSQL with audit logs and applicant notifications.
- **Review Applications (`/hr/applications`):** Preliminary Scheme of Recruitment (SOR) scrutiny, document verification, and status updates (`Eligible`, `Ineligible` with reason, `Requires Further Information`).
- **Shortlisting & Board Forwarding (`/hr/shortlist`):** Written exam & interview score entry, merit ranking, call letter dispatch, and forwarding recommendation dockets to the Director Board.
- **HR Support Inbox (`/hr/support` — `StaffSupportInboxPage.tsx`):** Respond to and resolve candidate vacancy, document, and application inquiries routed to `HR`.

### 4. Director Board Portal (`/director/*`)
- **Board Dashboard (`/director/dashboard`):** Live board-stage KPIs, division selection chart (`Recharts`), and merit-ranked priority dockets awaiting decision.
- **Shortlisted Applications (`/director/shortlisted`):** Searchable merit table and `DirectorEvaluationModal` displaying candidate dossiers, score breakdowns (`/200`), supporting documents, HR panel memos, and **Approve Appointment / Reject Candidate / Return to HR** actions persisted to PostgreSQL.
- **Approvals & Remarks (`/director/approvals`):** Final Board decision ledger, CSV export, and printable Official Board Recruitment Resolution records (`printBoardResolution.ts`).

### 5. System Admin Portal (`/admin/*`)
- **Admin Console (`/admin/dashboard`):** Live system KPIs, 7-day recruitment & review activity chart computed from PostgreSQL records (`Recharts`), role distribution breakdown, portal policy indicators, and searchable System Audit Trail with CSV export and event inspector modal.
- **User & Role Management (`/admin/users`):** Provision `HR`, `DIRECTOR`, `ADMIN`, and `APPLICANT` accounts in PostgreSQL, edit roles & division assignments, suspend/reactivate accounts, and view the RBAC Role Permissions Matrix.
- **Department & Portal Settings (`/admin/departments`):**
  - **EDL Divisions Directory:** Add, edit, activate/deactivate divisions, and assign HR coordinators.
  - **Portal Configuration:** Configure active recruitment cycle, max upload size (`2/5/10 MB`), allowed file formats, session idle timeout, registration/alert/maintenance toggles, and global portal announcement notice.
  - **Notification & Email Templates:** Customize Email/SMS/Portal notification templates with live rendered preview.
- **System Admin Support Inbox (`/admin/support` — `StaffSupportInboxPage.tsx`):** Handle `NIC_CORRECTION` and `TECHNICAL_ISSUE` tickets routed to `ADMIN`.

### 6. Shared Workspace Utilities & Real-Time Features
- **TopBar Quick Search (`GlobalQuickSearch.tsx`):** Live grouped navbar search across open vacancies, applications, and system users (for Admin) with URL deep-linking (`?vacancyId=`, `?appId=`) that directly opens the target modal.
- **TopBar Profile Dropdown (`ProfileMenu.tsx`):** Quick navigation to `My Profile`, `Calendar`, `Default app after login` preference, persistent `Dark Mode` toggle, and `Logout`.
- **Recruitment Calendar (`RecruitmentCalendarPage.tsx`):** Role-aware monthly calendar (`/<role>/calendar`) showing vacancy closing dates, exam/interview dates, and submissions.
- **Role-Aware Notifications & Firebase Cloud Messaging (`NotificationModal.tsx`, `firebaseMessaging.ts`, `firebase-messaging-sw.js`):**
  - TopBar bell with live unread badge, `Inbox` & `Tasks (Action Required)` filtering, click-to-navigate links, and master `ON / OFF` + category preferences.
  - **FCM Web & Background Push:** Opt-in browser push registration (`/api/push/register`), foreground toast popups in `DashboardLayout.tsx`, and background OS desktop notifications via Service Worker (`firebase-messaging-sw.js`) with notification-click deep navigation.
- **Trilingual Localization (`LanguageContext.tsx`, `LanguageSelector.tsx`, `translations.ts`):** Supports **English**, **සිංහල (Sinhala)**, and **தமிழ் (Tamil)** across navigation and key views.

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
           ├──► Rejected
           └──► Returned to HR ──► Shortlisted
```

---

## Tech Stack

### Frontend (`frontend/`)
- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v3.4 (`darkMode: 'class'`)
- **Routing:** React Router DOM v7 (`ProtectedRoute` + persistent `<Outlet />` shell in `DashboardLayout.tsx`)
- **HTTP Client:** Axios (`src/utils/apiClient.ts` with automatic JWT Bearer interceptor)
- **Maps & Geolocation:** Leaflet (`leaflet` + OpenStreetMap / Nominatim geocoding)
- **Push Messaging:** Firebase Web SDK (`firebase ^13.4.0` + `public/firebase-messaging-sw.js`)
- **Icons & Charts:** Lucide React, Recharts

### Backend & Database (`backend/`)
- **Framework:** Spring Boot `3.4.11` (Java 17, Maven)
- **Security:** Spring Security + stateless JWT (`jjwt 0.12.6`) + BCrypt password hashing
- **Document & AI Integrations:** Apache PDFBox `3.0.3` (PDF CV text extraction) + Google Gemini API (`ApplicantAiService`)
- **Push Delivery:** Firebase Admin SDK (`com.google.firebase:firebase-admin 9.4.3`)
- **Database:** PostgreSQL (`ceb_job_portal` / shared cloud PostgreSQL such as Neon) + Spring Data JPA (`ddl-auto: validate`)
- **Migrations:** Flyway (`V1__init_schema.sql`, `V2__seed_data.sql`, `V3__fcm_tokens.sql`, `V4__real_data_support.sql`, `V5__avatar_text_column.sql`)
- **Implemented API Controllers:**
  - `HealthController` (`/api/health`)
  - `AuthController` (`/api/auth/login`, `/api/auth/register`, `/api/auth/me`)
  - `PortalBootstrapController` (`/api/portal/settings`, `/api/portal/bootstrap`)
  - `VacancyController` (`/api/vacancies/**`, `/api/vacancies/{id}/toggle-save`)
  - `ApplicationController` (`/api/applications/**`, `/resubmit`, `/withdraw`, `/board-decision`)
  - `ProfileController` (`/api/profile`, `/api/profile/change-password`, `/api/profile/parse-cv`, `/api/profile/avatar`)
  - `AiAssistantController` (`/api/ai/applicant/status`, `/api/ai/applicant/chat`)
  - `SupportTicketController` (`/api/support`, `/api/support/{id}/respond`)
  - `NotificationController` (`/api/notifications/**`)
  - `PushNotificationController` (`/api/push/status`, `/register`, `/unregister`, `/send`, `/test`)
  - `AdminController` (`/api/admin/users/**`, `/departments/**`, `/settings`, `/templates/**`, `/audit-logs`)

---

## Project Structure

```text
EDL_Job_Portal/
├── README.md
├── backend/
│   ├── pom.xml
│   ├── firebase-service-account.json   # (git-ignored) Firebase Admin SDK key
│   └── src/main/
│       ├── java/lk/ceb/jobportal/
│       │   ├── CebJobPortalApplication.java
│       │   ├── config/          # DataInitializer, FirebaseConfig
│       │   ├── controller/      # Auth, PortalBootstrap, Vacancy, Application, Profile, AiAssistant, Support, Notification, Push, Admin, Health
│       │   ├── dto/             # AuthDtos, PortalDtos, PushDtos, AiDtos
│       │   ├── entity/          # JPA entities matching PostgreSQL schema
│       │   ├── exception/       # GlobalExceptionHandler
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, SecurityConfig, CustomUserDetailsService
│       │   └── service/         # AuthService, FcmPushService, PortalMapperService, CvParserService, ApplicantAiService
│       └── resources/
│           ├── application.yml
│           ├── application-local.yml   # (git-ignored) local / shared Neon DB & Gemini credentials
│           └── db/migration/    # V1__init_schema.sql .. V5__avatar_text_column.sql
└── frontend/
    ├── .env.local               # (git-ignored) VITE_API_BASE_URL & Firebase Web/VAPID config
    ├── package.json
    ├── tailwind.config.js
    ├── public/
    │   └── firebase-messaging-sw.js    # Background Web Push service worker
    └── src/
        ├── App.tsx              # Protected routes & persistent layouts
        ├── components/          # Shared & role UI (EdlJobPortalLogo, LanguageSelector, MapLocationPickerModal, ProfileMenu, NotificationModal, GlobalQuickSearch, DirectorEvaluationModal, CvImportModal, ApplicantAiAssistant)
        ├── contexts/            # AuthContext, LanguageContext
        ├── data/                # TypeScript domain interfaces & policy defaults
        ├── i18n/                # Trilingual translations (en, si, ta)
        ├── pages/               # public, applicant, hr, director, admin, common (Calendar, StaffSupportInbox)
        ├── routes/              # ProtectedRoute
        ├── types/               # Shared TypeScript interfaces
        └── utils/               # apiClient, portalStorage (live PostgreSQL store), firebaseMessaging, print helpers
```

---

## Getting Started

### Prerequisites
- **Node.js 18+** & **npm** (Frontend)
- **Java JDK 17+** & **Apache Maven** (Backend)
- **PostgreSQL 17** (Database)

### 1. Database Setup (Local or Shared Cloud PostgreSQL)
1. Create a PostgreSQL database named **`ceb_job_portal`** locally (e.g., via pgAdmin 4 or `psql`), **or** connect all team members to a shared cloud PostgreSQL instance (e.g., Neon).
2. Configure your connection credentials using either:
   - Environment variables: `SPRING_DATASOURCE_URL`, `DB_USERNAME`, `DB_PASSWORD`, **or**
   - A git-ignored local file `backend/src/main/resources/application-local.yml`:
     ```yaml
     spring:
       datasource:
         url: jdbc:postgresql://localhost:5432/ceb_job_portal   # or shared cloud JDBC URL
         username: postgres
         password: your_postgres_password
     ```
*(Tables, seed data, and schema upgrades `V1`–`V5` are applied automatically on startup by Flyway.)*

#### Shared Cloud Database with Neon (Recommended for Team Development)
The team can share **one Neon serverless PostgreSQL database**, so accounts, vacancies, applications, and profile pictures created by one developer are instantly visible to everyone.

1. Create a free project at [Neon Console](https://console.neon.tech) and click **Connect** (turn **Connection pooling OFF** to get the direct connection).
2. Convert the connection string `postgresql://<user>:<password>@<host>/<db>?sslmode=require&channel_binding=require` into JDBC format (drop `channel_binding`) in `backend/src/main/resources/application-local.yml`:
   ```yaml
   spring:
     datasource:
       url: jdbc:postgresql://<neon-host>/<db-name>?sslmode=require
       username: <neon-user>
       password: <neon-password>
   ```
3. Run `mvn spring-boot:run` — Flyway creates all tables (`V1`–`V5`) and seeds the demo accounts on first startup.
4. Share the credentials with teammates **privately** (never commit them); each developer pastes them into their own git-ignored `application-local.yml`.

> **Note:** Neon is PostgreSQL, so no code changes are needed to switch between local and cloud databases. Never commit real database credentials to GitHub.

### 2. Optional: Firebase Cloud Messaging & Gemini AI Assistant
1. **Firebase Push Notifications:**
   - **Backend:** Place your Firebase Admin SDK JSON file at `backend/firebase-service-account.json` (git-ignored; backend starts normally without it with FCM delivery inactive).
   - **Frontend:** Create `frontend/.env.local` (git-ignored) with your Firebase Web config & VAPID key:
     ```env
     VITE_API_BASE_URL=http://localhost:8080
     VITE_FIREBASE_API_KEY=...
     VITE_FIREBASE_AUTH_DOMAIN=...
     VITE_FIREBASE_PROJECT_ID=...
     VITE_FIREBASE_STORAGE_BUCKET=...
     VITE_FIREBASE_MESSAGING_SENDER_ID=...
     VITE_FIREBASE_APP_ID=...
     VITE_FIREBASE_VAPID_KEY=...
     ```
2. **Applicant AI Assistant (Google Gemini):**
   - Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, defaulting to `gemini-3.5-flash-lite`) via environment variable or under `app.ai.gemini.api-key` in `application-local.yml`. (Without a key, the assistant status reports unconfigured while the rest of the portal runs normally.)

### 3. Run Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```
Verify at `http://localhost:8080/api/health` and `http://localhost:8080/api/push/status`.

### 4. Run Frontend (`http://localhost:5173`)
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

## Seeded Accounts (`DataInitializer` / PostgreSQL)

All seeded initial accounts use password **`password123`** (external candidates can also register new accounts at `/register`):

| Role | Email | Default User |
|---|---|---|
| **Job Applicant** | `applicant@edl.lk` | Chamalka Ekanayaka |
| **HR / Recruitment Staff** | `hr@edl.lk` | Nimali Senanayake |
| **Director Board Member** | `director@edl.lk` | Eng. Priyantha Silva |
| **System Administrator** | `admin@edl.lk` | Chaminda Rathnayake |
