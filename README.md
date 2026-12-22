# EDL Job & Recruitment Portal (`EDL_Job_Portal`)

A modern, full-stack web-based recruitment and job management platform for **Electricity Distribution Lanka (EDL)**. The portal streamlines the entire public-sector recruitment lifecycle—from vacancy publication, saved jobs, interactive map profile onboarding, and helpdesk inquiries to HR scrutiny, merit shortlisting, Director Board ratification, real-time FCM push notifications, and system-wide governance backed by **Spring Boot + PostgreSQL**.

---

## Key Features & Role Portals

### 1. Public Authentication & Route Guard (`/login`, `/register`)
- **Live JWT Portal Login (`LoginPage.tsx`):** Authenticates directly against PostgreSQL (`/api/auth/login`) with BCrypt verification, role-based landing page redirection, suspended-account blocking, **Forgot Password 6-Digit Email OTP Recovery (`ForgotPasswordModal.tsx` → `/api/auth/forgot-password/**`)**, and live real-time Maintenance Mode status & recovery countdown (`/api/maintenance`, `/api/maintenance/events`).
- **Applicant Self-Registration with 6-Digit Email OTP Verification (`RegisterPage.tsx`):** Two-step registration flow that sends a BCrypt-hashed **6-digit OTP code** via Gmail SMTP (`/api/auth/send-registration-otp` → `/api/auth/verify-registration-otp` with 10-minute expiry, 30-second resend cooldown, and 5-attempt limit) before unlocking profile details (`/api/auth/register`), initializes `candidate_profiles` & Document Vault slots in PostgreSQL, and enforces Admin registration & maintenance toggles.
- **Role-Based Route Protection (`ProtectedRoute.tsx`):** Guards `/applicant/*`, `/hr/*`, `/director/*`, and `/admin/*` routes using authenticated JWT roles.

### 2. Applicant Portal (`/applicant/*`)
- **Applicant Overview (`/applicant/dashboard`):** Live admin announcement banner, rotating EDL Recruitment Guidelines & SOR carousel, application metrics, 5-step progress tracker, FAQ helpline card with direct link to Support Inquiries, and an **Applicant AI Assistant (`ApplicantAiAssistant.tsx`)** powered by Google Gemini with live vacancy & application context, trilingual (`EN` / `සිංහල` / `தமிழ்`) prompts, and quick-navigation portal links.
- **Explore Vacancies & Saved Jobs (`/applicant/vacancies`):**
  - Searchable directory of live `PUBLISHED` vacancies with division & employment-type filters and a 3-step application modal (`Details` → `Apply` → `Confirmation`).
  - **Bookmark / Save Job (`Saved Jobs` Tab):** Save/unsave vacancies to PostgreSQL (`saved_vacancies`), sort saved roles by urgency, highlight closing-soon postings (`0–5` days left), and trigger automatic Option A daily deadline countdown reminders (`5 → 4 → 3 → 2 → 1 → Closes Today`).
- **My Applications (`/applicant/applications`):** Status filter tabs across all 9 recruitment statuses, vertical audit timeline modal, early-stage withdrawal, missing-document resubmission (`Requires Further Information`), and printable exam/interview call letters (`printCallLetter.ts`).
- **My Candidate Profile (`/applicant/profile`):** Dynamic completeness meter, **Profile Picture Upload & Removal** (client-side `<canvas>` resize/compression synced live to the Profile Hero card & TopBar `ProfileMenu`, persisted as `TEXT` in PostgreSQL), Personal Details, Education & Work Experience CRUD, **CV Auto-Fill Qualification Import (`CvImportModal.tsx` + Apache PDFBox)** to parse PDF CVs into editable education entries & save to the vault, Reusable Document Vault (enforcing Admin upload policies), BCrypt password updates (`/api/profile/change-password`), an interactive **Map Location Picker (`MapLocationPickerModal.tsx`)** using Leaflet + OpenStreetMap to pin and auto-fill Address, District, Province, and GPS coordinates, and **Permanent Account Deletion (`DeleteAccountModal.tsx` → `DELETE /api/profile/account`)** previewing registered/saved vacancies and system records to erase with a multi-step deletion animation.
- **Candidate Helpdesk & Support Inquiries (`/applicant/support` — `CandidateSupportPage.tsx`):** Submit inquiries with **category-based auto-routing** (`Vacancy Clarification`, `Document Upload Issue`, `Application Status` → **HR**; `NIC Correction`, `Technical Issue` → **System Admin**), link applications/vacancies, and track live official replies (`OPEN` / `IN_PROGRESS` / `RESOLVED`).

### 3. HR & Recruitment Portal (`/hr/*`)
- **HR Dashboard (`/hr/dashboard`):** Live recruitment KPIs, pipeline & division charts (`Recharts`), and recent candidate activity.
- **Vacancy Management (`/hr/vacancies`):** Create, edit, configure vacancy selection cutoffs/rules, publish (`DRAFT` → `PUBLISHED`), and close (`CLOSED`) EDL vacancies in PostgreSQL with audit logs and applicant notifications.
- **Review Applications (`/hr/applications`):** Preliminary Scheme of Recruitment (SOR) scrutiny, document verification, and status updates (`Eligible`, `Ineligible` with reason, `Requires Further Information`).
- **Shortlisting & Board Forwarding (`/hr/shortlist`):** Written exam & interview score entry, merit ranking, call letter dispatch, and forwarding recommendation dockets to the Director Board.
- **HR Support Inbox (`/hr/support` — `StaffSupportInboxPage.tsx`):** Respond to and resolve candidate vacancy, document, and application inquiries routed to `HR`.

### 4. Director Board Portal (`/director/*`)
- **Board Dashboard (`/director/dashboard`):** Live board-stage KPIs, division selection chart (`Recharts`), and merit-ranked priority dockets awaiting decision.
- **Shortlisted Applications (`/director/shortlisted`):** Searchable merit table and `DirectorEvaluationModal` displaying candidate dossiers, score breakdowns (`/200`), **inline document preview & download** from PostgreSQL / Backblaze B2 (`ApplicationDocumentPreviewModal`), HR panel memos, and **Approve Appointment / Reject Candidate / Return to HR** actions persisted to PostgreSQL (with **asynchronous Gmail SMTP approval emails** dispatched using the Admin `BOARD_APPROVED` template).
- **Approvals & Remarks (`/director/approvals`):** Final Board decision ledger, CSV export, and printable Official Board Recruitment Resolution records (`printBoardResolution.ts`).

### 5. System Admin Portal (`/admin/*`)
- **Admin Console (`/admin/dashboard`):** Live system KPIs, 7-day recruitment & review activity chart computed from PostgreSQL records (`Recharts`), role distribution breakdown, portal policy indicators, **Scheduled & Emergency Maintenance Control Center (`MaintenanceControlPanel.tsx`)**, and a paginated, filterable System Audit Trail (`TablePagination.tsx`) with CSV export and event inspector modal featuring an embedded **Applicant GPS Location Map (`AuditApplicantLocationMap.tsx`)** when candidate coordinates are available.
- **Scheduled & Emergency Maintenance Mode (`MaintenanceControlPanel`, `MaintenanceController`, `MaintenanceModeFilter`):**
  - Schedule future maintenance windows with custom notice messages, optional recovery timestamps, cross-role notifications, and automatic `@Scheduled` activation & recovery.
  - Trigger immediate **Emergency Maintenance Lock** (with 2-step confirmation) or **End Maintenance Early** in real time without page reloads via `/api/maintenance/events` SSE (`MaintenanceContext.tsx`).
  - Displays a compact **Liquid Glass** top-right countdown pill (`MaintenanceUI.tsx`) adapting automatically to Light and Dark themes, plus an **optional full-width warning banner** toggle (`PATCH /api/admin/maintenance/banner`), and enforces HTTP `503 MAINTENANCE_MODE` on non-`ADMIN` API calls while automatically unlocking users when maintenance completes.
- **User & Role Management (`/admin/users`):** Provision `HR`, `DIRECTOR`, `ADMIN`, and `APPLICANT` accounts in PostgreSQL, edit roles & division assignments, suspend/reactivate accounts, trigger **"Send Password Reset"** OTP emails (`/api/admin/users/{id}/send-password-reset`), and view the RBAC Role Permissions Matrix.
- **Department, Branding & Portal Settings (`/admin/departments`):**
  - **EDL Divisions Directory:** Add, edit, activate/deactivate divisions, and assign HR coordinators.
  - **Portal Configuration:** Configure active recruitment cycle, max upload size (`2/5/10 MB`), allowed file formats, session idle timeout, registration/alert/maintenance toggles, and global portal announcement notice.
  - **Enterprise Seasonal Branding (`SeasonalBrandingPanel.tsx`):** Configure subtle seasonal accents (e.g., EDL logo crests, chatbot accessories, top-bar greeting pill) synchronized in real time via `/api/branding/events`.
  - **Notification & Email Templates:** Customize Email/SMS/Portal notification templates with live rendered preview.
- **System Admin Support Inbox (`/admin/support` — `StaffSupportInboxPage.tsx`):** Handle `NIC_CORRECTION` and `TECHNICAL_ISSUE` tickets routed to `ADMIN`.

### 6. Shared Workspace Utilities & Real-Time Features
- **TopBar Quick Search (`GlobalQuickSearch.tsx`):** Live grouped navbar search across open vacancies, applications, and system users (for Admin) with URL deep-linking (`?vacancyId=`, `?appId=`) that directly opens the target modal.
- **TopBar Profile Dropdown (`ProfileMenu.tsx`):** Quick navigation to `My Profile`, `Calendar`, `Default app after login` preference, persistent `Dark Mode` toggle, and `Logout`.
- **Recruitment Calendar (`RecruitmentCalendarPage.tsx`):** Role-aware monthly calendar (`/<role>/calendar`) showing vacancy closing dates, exam/interview dates, and submissions.
- **Real-Time In-App Sync & Notifications (`RealtimeController`, `PortalEventBroadcaster`, `realtimeClient.ts`, `NotificationModal.tsx`):**
  - **Live SSE + PostgreSQL `LISTEN/NOTIFY`:** Keeps a persistent Server-Sent Events stream (`/api/realtime/stream`) synchronized across browser sessions and shared Neon backend instances, updating bell badges and showing instant in-app popups whenever applications, statuses, or support tickets change.
  - TopBar bell with live unread badge, `Inbox` & `Tasks (Action Required)` filtering, click-to-navigate links, and master `ON / OFF` + category preferences.
- **Branded Firebase Cloud Messaging Web & Background Push (`firebaseMessaging.ts`, `firebase-messaging-sw.js`):** Opt-in browser push registration (`/api/push/register`), branded **`EDL Job Portal`** foreground toasts in `DashboardLayout.tsx`, and background OS desktop notifications carrying the EDL lightning logo (`push-icon.png` / `push-badge.png`) with notification-click deep navigation.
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
- **Document, Email & AI Integrations:** Apache PDFBox `3.0.3` (PDF CV text extraction), **Backblaze B2 Private Object Storage** (`software.amazon.awssdk:s3 2.29.45` via `B2StorageService` with named user folders), Spring Boot Mail (`spring-boot-starter-mail` over Gmail SMTP + `@Async` HTML/text email dispatch via `EmailService`), and Google Gemini API (`ApplicantAiService`)
- **Real-Time & Push Delivery:** Server-Sent Events + PostgreSQL `LISTEN/NOTIFY` (`RealtimeEventHub`, `PortalEventBroadcaster`, `MaintenanceEventService`, `SeasonalBrandingEventService`) & Firebase Admin SDK (`com.google.firebase:firebase-admin 9.4.3`)
- **Database:** PostgreSQL (`ceb_job_portal` / shared cloud PostgreSQL such as Neon) + Spring Data JPA (`ddl-auto: validate`)
- **Migrations:** Flyway (`V1__init_schema.sql` .. `V12__maintenance_banner_toggle.sql`)
- **Implemented API Controllers:**
  - `HealthController` (`/api/health` including `mailConfigured` status)
  - `AuthController` (`/api/auth/login`, `/api/auth/send-registration-otp`, `/api/auth/verify-registration-otp`, `/api/auth/forgot-password/**`, `/api/auth/register`, `/api/auth/me`)
  - `PortalBootstrapController` (`/api/portal/settings`, `/api/portal/bootstrap`)
  - `MaintenanceController` (`/api/maintenance`, `/api/maintenance/events`, `/api/admin/maintenance/**`)
  - `SeasonalBrandingController` (`/api/branding`, `/api/branding/events`, `/api/admin/branding/**`)
  - `VacancyController` (`/api/vacancies/**`, `/api/vacancies/{id}/toggle-save`)
  - `ApplicationController` (`/api/applications/**`, `/documents/**`, `/resubmit`, `/withdraw`, `/board-decision`)
  - `ProfileController` (`/api/profile`, `/api/profile/change-password`, `/api/profile/parse-cv`, `/api/profile/avatar`, `/api/profile/account`)
  - `RealtimeController` (`/api/realtime/stream`)
  - `AiAssistantController` (`/api/ai/applicant/status`, `/api/ai/applicant/chat`)
  - `SupportTicketController` (`/api/support`, `/api/support/{id}/respond`)
  - `NotificationController` (`/api/notifications/**`)
  - `PushNotificationController` (`/api/push/status`, `/register`, `/unregister`, `/send`, `/test`)
  - `AdminController` (`/api/admin/users/**`, `/departments/**`, `/settings`, `/templates/**`, `/audit-logs`, `/audit-logs/{id}/applicant-location`)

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
│       │   ├── controller/      # Auth, PortalBootstrap, Maintenance, SeasonalBranding, Vacancy, Application, Profile, Realtime, AiAssistant, Support, Notification, Push, Admin, Health
│       │   ├── dto/             # AuthDtos, MaintenanceDtos, SeasonalBrandingDtos, PortalDtos, PushDtos, AiDtos
│       │   ├── entity/          # JPA entities matching PostgreSQL schema (incl. EmailVerificationOtp, PasswordResetOtp, SeasonalBrandingConfig)
│       │   ├── exception/       # GlobalExceptionHandler
│       │   ├── repository/      # Spring Data JPA repositories
│       │   ├── security/        # JwtService, JwtAuthenticationFilter, MaintenanceModeFilter, SecurityConfig, CustomUserDetailsService
│       │   └── service/         # AuthService, B2StorageService, EmailService, MaintenanceService, MaintenanceEventService, SeasonalBrandingService, FcmPushService, PortalMapperService, PortalEventBroadcaster, RealtimeEventHub, CvParserService, ApplicantAiService
│       └── resources/
│           ├── application.yml
│           ├── application-local.yml   # (git-ignored) local / shared Neon DB, Backblaze B2, Gmail SMTP & Gemini credentials
│           └── db/migration/    # V1__init_schema.sql .. V12__maintenance_banner_toggle.sql
└── frontend/
    ├── .env.local               # (git-ignored) VITE_API_BASE_URL & Firebase Web/VAPID config
    ├── package.json
    ├── tailwind.config.js
    ├── public/
    │   ├── firebase-messaging-sw.js    # Background Web Push service worker
    │   ├── push-icon.png / push-badge.png  # Branded EDL notification icons
    └── src/
        ├── App.tsx              # Protected routes & persistent layouts
        ├── components/          # Shared & role UI (EdlJobPortalLogo, MaintenanceUI, MaintenanceControlPanel, AuditApplicantLocationMap, SeasonalBrandingPanel, SeasonalOrnaments, LanguageSelector, MapLocationPickerModal, ProfileMenu, NotificationModal, GlobalQuickSearch, DirectorEvaluationModal, CvImportModal, DeleteAccountModal, ApplicantAiAssistant)
        ├── contexts/            # AuthContext, LanguageContext, MaintenanceContext, SeasonalBrandingContext
        ├── data/                # TypeScript domain interfaces & policy defaults
        ├── i18n/                # Trilingual translations (en, si, ta)
        ├── pages/               # public, applicant, hr, director, admin, common (Calendar, StaffSupportInbox)
        ├── routes/              # ProtectedRoute
        ├── types/               # Shared TypeScript interfaces
        └── utils/               # apiClient, portalStorage, realtimeClient, firebaseMessaging, print helpers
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
*(Tables, seed data, and schema upgrades `V1`–`V12` are applied automatically on startup by Flyway.)*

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
3. Run `mvn spring-boot:run` — Flyway creates all tables (`V1`–`V12`) and seeds the demo accounts on first startup.
4. Share the credentials with teammates **privately** (never commit them); each developer pastes them into their own git-ignored `application-local.yml`.

> **Note:** Neon is PostgreSQL, so no code changes are needed to switch between local and cloud databases. Never commit real database credentials to GitHub.

### 2. Optional Integrations: Gmail SMTP, Backblaze B2 Storage, Firebase Push & Gemini AI
1. **Gmail SMTP (`EmailService.java`):**
   - Required for sending **6-digit registration & password-reset OTP codes** and **Director Board appointment approval emails**.
   - Enable **2-Step Verification** on your Google Account and create a 16-character **App Password**.
   - Add under the single `spring:` key in `backend/src/main/resources/application-local.yml` (or set `MAIL_USERNAME` / `MAIL_PASSWORD` env vars):
     ```yaml
     spring:
       mail:
         username: yourgmail@gmail.com
         password: your_16_char_app_password
     ```
   - Verify `"mailConfigured": true` at `http://localhost:8080/api/health`.
2. **Backblaze B2 Private Document Storage (`B2StorageService.java`):**
   - Stores uploaded CVs and certificates in a private S3-compatible Backblaze B2 bucket organized by applicant name & ID (falling back cleanly to PostgreSQL/local storage when disabled).
   - Set environment variables (`B2_ENABLED`, `B2_ENDPOINT`, `B2_REGION`, `B2_BUCKET`, `B2_KEY_ID`, `B2_APPLICATION_KEY`) or add under `app.storage.b2:` in `application-local.yml`.
3. **Firebase Push Notifications:**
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
4. **Applicant AI Assistant (Google Gemini):**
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
