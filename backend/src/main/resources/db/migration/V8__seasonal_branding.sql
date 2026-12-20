CREATE TABLE IF NOT EXISTS seasonal_branding_config (
    id                        BIGINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    active_preset             VARCHAR(40)  NOT NULL DEFAULT 'DEFAULT',
    logo_ornament_enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    chatbot_ornament_enabled  BOOLEAN      NOT NULL DEFAULT TRUE,
    greeting_pill_enabled     BOOLEAN      NOT NULL DEFAULT TRUE,
    custom_greeting           VARCHAR(120),
    updated_by                BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    updated_by_name           VARCHAR(150) NOT NULL DEFAULT 'System',
    created_at                TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMP    NOT NULL DEFAULT NOW()
);

INSERT INTO seasonal_branding_config (
    id,
    active_preset,
    logo_ornament_enabled,
    chatbot_ornament_enabled,
    greeting_pill_enabled,
    custom_greeting,
    updated_by_name
) VALUES (
    1,
    'DEFAULT',
    TRUE,
    TRUE,
    TRUE,
    NULL,
    'System'
)
ON CONFLICT (id) DO NOTHING;
