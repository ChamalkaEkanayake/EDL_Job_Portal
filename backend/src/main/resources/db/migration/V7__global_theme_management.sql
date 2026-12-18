CREATE TABLE IF NOT EXISTS global_theme_config (
    id                      BIGINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    current_theme           VARCHAR(40)  NOT NULL DEFAULT 'DEFAULT',
    animations_enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    festive_banner_enabled  BOOLEAN      NOT NULL DEFAULT TRUE,
    scheduled_theme         VARCHAR(40),
    scheduled_activate_at   TIMESTAMP,
    auto_seasonal_enabled   BOOLEAN      NOT NULL DEFAULT FALSE,
    updated_by              BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    updated_by_name         VARCHAR(150) NOT NULL DEFAULT 'System',
    created_at              TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMP    NOT NULL DEFAULT NOW()
);

INSERT INTO global_theme_config (
    id, current_theme, animations_enabled, festive_banner_enabled, auto_seasonal_enabled, updated_by_name
) VALUES (
    1, 'DEFAULT', TRUE, TRUE, FALSE, 'System'
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS theme_change_history (
    id                      BIGSERIAL PRIMARY KEY,
    previous_theme          VARCHAR(40)  NOT NULL,
    new_theme               VARCHAR(40)  NOT NULL,
    animations_enabled      BOOLEAN      NOT NULL,
    festive_banner_enabled  BOOLEAN      NOT NULL,
    changed_by              BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    changed_by_name         VARCHAR(150) NOT NULL,
    changed_by_email        VARCHAR(150) NOT NULL,
    note                    VARCHAR(255),
    changed_at              TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_theme_history_changed_at
    ON theme_change_history (changed_at DESC);
