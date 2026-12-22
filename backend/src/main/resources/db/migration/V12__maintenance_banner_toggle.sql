ALTER TABLE portal_settings
    ADD COLUMN IF NOT EXISTS maintenance_show_banner BOOLEAN NOT NULL DEFAULT FALSE;
