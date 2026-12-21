-- Internal HR selection rule (applicant threshold + mode) on job vacancies, hidden from applicants (V5)

ALTER TABLE job_vacancies
    ADD COLUMN IF NOT EXISTS exam_threshold INTEGER NOT NULL DEFAULT 50,
    ADD COLUMN IF NOT EXISTS selection_mode VARCHAR(20) NOT NULL DEFAULT 'AUTO';
