CREATE TABLE IF NOT EXISTS password_reset_otps (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(150) NOT NULL UNIQUE,
    otp_hash      VARCHAR(255) NOT NULL,
    expires_at    TIMESTAMP    NOT NULL,
    attempts      INTEGER      NOT NULL DEFAULT 0,
    verified      BOOLEAN      NOT NULL DEFAULT FALSE,
    reset_token   VARCHAR(100),
    last_sent_at  TIMESTAMP    NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);
