-- Real-Data Portal Support: coordinates, call letter instructions, saved vacancies, support tickets, and EDL account alignment (V4)

ALTER TABLE candidate_profiles
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE applications
    ADD COLUMN IF NOT EXISTS call_letter_instructions TEXT;

CREATE TABLE IF NOT EXISTS saved_vacancies (
    id          BIGSERIAL PRIMARY KEY,
    user_email  VARCHAR(150) NOT NULL,
    vacancy_id  BIGINT       NOT NULL REFERENCES job_vacancies(id) ON DELETE CASCADE,
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_saved_vacancy_user UNIQUE (user_email, vacancy_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_vacancies_email ON saved_vacancies (user_email);

CREATE TABLE IF NOT EXISTS support_tickets (
    id             BIGSERIAL PRIMARY KEY,
    ticket_no      VARCHAR(40)  NOT NULL UNIQUE,
    applicant_name VARCHAR(150) NOT NULL,
    applicant_email VARCHAR(150) NOT NULL,
    category       VARCHAR(60)  NOT NULL,
    assigned_role  VARCHAR(30)  NOT NULL,
    reference_no   VARCHAR(60),
    subject        VARCHAR(255) NOT NULL,
    message        TEXT         NOT NULL,
    status         VARCHAR(30)  NOT NULL DEFAULT 'OPEN',
    staff_reply    TEXT,
    responded_by   VARCHAR(150),
    responded_role VARCHAR(30),
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_email ON support_tickets (applicant_email);
CREATE INDEX IF NOT EXISTS idx_support_tickets_role  ON support_tickets (assigned_role);

-- Migrate legacy @ceb.lk seeded accounts to @edl.lk if not already present
UPDATE users u
SET email = REPLACE(u.email, '@ceb.lk', '@edl.lk')
WHERE u.email LIKE '%@ceb.lk'
  AND NOT EXISTS (
      SELECT 1 FROM users u2 WHERE LOWER(u2.email) = LOWER(REPLACE(u.email, '@ceb.lk', '@edl.lk'))
  );

UPDATE job_vacancies
SET job_code = REPLACE(job_code, 'CEB-REC-', 'EDL-REC-')
WHERE job_code LIKE 'CEB-REC-%'
  AND NOT EXISTS (
      SELECT 1 FROM job_vacancies j2 WHERE j2.job_code = REPLACE(job_vacancies.job_code, 'CEB-REC-', 'EDL-REC-')
  );
