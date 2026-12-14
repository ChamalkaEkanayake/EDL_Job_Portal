-- FCM Browser Push Token Registry (V3)

CREATE TABLE fcm_tokens (
    id           BIGSERIAL PRIMARY KEY,
    user_email   VARCHAR(150) NOT NULL,
    user_role    VARCHAR(30)  NOT NULL DEFAULT 'APPLICANT',
    token        TEXT         NOT NULL UNIQUE, 
    device_label VARCHAR(150),
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_fcm_tokens_email ON fcm_tokens (user_email);
CREATE INDEX idx_fcm_tokens_role  ON fcm_tokens (user_role);
