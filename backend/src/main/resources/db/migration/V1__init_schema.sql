-- CEB Job & Recruitment Portal — Initial Schema (V1)

CREATE TABLE departments (
    id                      BIGSERIAL PRIMARY KEY,
    code                    VARCHAR(20)  NOT NULL UNIQUE,
    name                    VARCHAR(150) NOT NULL UNIQUE,
    head_of_division        VARCHAR(150) NOT NULL,
    assigned_hr_coordinator VARCHAR(150),
    location                VARCHAR(180) NOT NULL,
    status                  VARCHAR(20)  NOT NULL DEFAULT 'Active',
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(30)  NOT NULL,
    department    VARCHAR(150) NOT NULL DEFAULT 'External Candidate',
    status        VARCHAR(20)  NOT NULL DEFAULT 'Active',
    avatar_url    VARCHAR(500),
    last_active   TIMESTAMP,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE candidate_profiles (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    nic        VARCHAR(30),
    dob        DATE,
    gender     VARCHAR(30),
    phone      VARCHAR(40),
    address    VARCHAR(300),
    district   VARCHAR(80),
    province   VARCHAR(80),
    bio        TEXT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE candidate_educations (
    id                BIGSERIAL PRIMARY KEY,
    profile_id        BIGINT       NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    title             VARCHAR(200) NOT NULL,
    institution       VARCHAR(200) NOT NULL,
    field_of_study    VARCHAR(180),
    completion_year   VARCHAR(10),
    grade_or_class    VARCHAR(120),
    professional_body VARCHAR(150)
);

CREATE TABLE candidate_experiences (
    id                BIGSERIAL PRIMARY KEY,
    profile_id        BIGINT       NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    role              VARCHAR(150) NOT NULL,
    organization      VARCHAR(200) NOT NULL,
    start_date        VARCHAR(20)  NOT NULL,
    end_date          VARCHAR(20),
    currently_working BOOLEAN      NOT NULL DEFAULT FALSE,
    responsibilities  TEXT
);

CREATE TABLE candidate_vault_documents (
    id            BIGSERIAL PRIMARY KEY,
    profile_id    BIGINT       NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
    slot_key      VARCHAR(40)  NOT NULL,
    label         VARCHAR(150) NOT NULL,
    required      BOOLEAN      NOT NULL DEFAULT FALSE,
    file_name     VARCHAR(255),
    stored_path   VARCHAR(500),
    file_size     VARCHAR(40),
    uploaded_date DATE
);

CREATE TABLE job_vacancies (
    id              BIGSERIAL PRIMARY KEY,
    job_code        VARCHAR(40)  NOT NULL UNIQUE,
    title           VARCHAR(200) NOT NULL,
    department      VARCHAR(150) NOT NULL,
    location        VARCHAR(180) NOT NULL,
    employment_type VARCHAR(40)  NOT NULL,
    vacancies_count INT          NOT NULL DEFAULT 1,
    closing_date    DATE         NOT NULL,
    description     TEXT         NOT NULL,
    qualifications  TEXT         NOT NULL,
    requirements    TEXT         NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    created_at      DATE         NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE applications (
    id                  BIGSERIAL PRIMARY KEY,
    reference_no        VARCHAR(40)  NOT NULL UNIQUE,
    vacancy_id          BIGINT       NOT NULL REFERENCES job_vacancies(id),
    applicant_user_id   BIGINT       REFERENCES users(id),
    candidate_name      VARCHAR(150) NOT NULL,
    candidate_nic       VARCHAR(30)  NOT NULL,
    candidate_email     VARCHAR(150) NOT NULL,
    candidate_phone     VARCHAR(40),
    age                 INT,
    gender              VARCHAR(20),
    district            VARCHAR(80),
    education_summary   TEXT,
    experience_years    INT          NOT NULL DEFAULT 0,
    status              VARCHAR(50)  NOT NULL DEFAULT 'Submitted',
    status_remark       TEXT,
    ineligible_reason   TEXT,
    requested_doc_label VARCHAR(200),
    requested_info_note TEXT,
    exam_marks          INT,
    interview_marks     INT,
    merit_rank          INT,
    hr_remarks          TEXT,
    board_remarks       TEXT,
    call_letter_type    VARCHAR(150),
    call_letter_date    VARCHAR(40),
    call_letter_time    VARCHAR(60),
    call_letter_venue   VARCHAR(250),
    call_letter_index   VARCHAR(60),
    applied_date        DATE         NOT NULL DEFAULT CURRENT_DATE,
    updated_at          TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE application_documents (
    id             BIGSERIAL PRIMARY KEY,
    application_id BIGINT       NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    name           VARCHAR(255) NOT NULL,
    doc_type       VARCHAR(60)  NOT NULL,
    status         VARCHAR(30)  NOT NULL DEFAULT 'Pending',
    file_size      VARCHAR(40),
    stored_path    VARCHAR(500)
);

CREATE TABLE application_timeline (
    id             BIGSERIAL PRIMARY KEY,
    application_id BIGINT       NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    event_time     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status         VARCHAR(50)  NOT NULL,
    title          VARCHAR(200) NOT NULL,
    note           TEXT,
    actor          VARCHAR(150) NOT NULL
);

CREATE TABLE portal_settings (
    id                              BIGINT PRIMARY KEY,
    recruitment_cycle               VARCHAR(30) NOT NULL DEFAULT '2026/2027',
    max_upload_size_mb              INT         NOT NULL DEFAULT 5,
    allowed_file_types              VARCHAR(30) NOT NULL DEFAULT 'PDF_ONLY',
    session_timeout_minutes         INT         NOT NULL DEFAULT 30,
    allow_applicant_registration    BOOLEAN     NOT NULL DEFAULT TRUE,
    require_jp_certification_notice BOOLEAN     NOT NULL DEFAULT TRUE,
    automated_candidate_alerts      BOOLEAN     NOT NULL DEFAULT TRUE,
    maintenance_mode                BOOLEAN     NOT NULL DEFAULT FALSE,
    announcement_banner             TEXT
);

CREATE TABLE notification_templates (
    id                BIGSERIAL PRIMARY KEY,
    event_key         VARCHAR(60)  NOT NULL UNIQUE,
    title             VARCHAR(150) NOT NULL,
    trigger_status    VARCHAR(60)  NOT NULL,
    email_enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    sms_enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
    portal_enabled    BOOLEAN      NOT NULL DEFAULT TRUE,
    subject           VARCHAR(255) NOT NULL,
    body              TEXT         NOT NULL,
    footer_disclaimer TEXT,
    last_updated      DATE         NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE notifications (
    id              BIGSERIAL PRIMARY KEY,
    target_role     VARCHAR(30)  NOT NULL,
    target_email    VARCHAR(150),
    title           VARCHAR(300) NOT NULL,
    category        VARCHAR(40)  NOT NULL,
    status_tag      VARCHAR(60)  NOT NULL,
    action_required BOOLEAN      NOT NULL DEFAULT FALSE,
    action_path     VARCHAR(150),
    is_read         BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id         BIGSERIAL PRIMARY KEY,
    timestamp  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actor_name VARCHAR(150) NOT NULL,
    actor_role VARCHAR(30)  NOT NULL,
    action     VARCHAR(200) NOT NULL,
    target     VARCHAR(255) NOT NULL,
    category   VARCHAR(40)  NOT NULL,
    severity   VARCHAR(20)  NOT NULL DEFAULT 'INFO',
    ip_address VARCHAR(60)  NOT NULL DEFAULT '127.0.0.1',
    details    TEXT
);
