ALTER TABLE portal_settings
    ADD COLUMN IF NOT EXISTS maintenance_message VARCHAR(400),
    ADD COLUMN IF NOT EXISTS maintenance_scheduled_start TIMESTAMP,
    ADD COLUMN IF NOT EXISTS maintenance_scheduled_end TIMESTAMP,
    ADD COLUMN IF NOT EXISTS maintenance_updated_by VARCHAR(150),
    ADD COLUMN IF NOT EXISTS maintenance_updated_at TIMESTAMP;
