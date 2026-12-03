-- Публичные заявки (форма на главной странице, без авторизации)
CREATE TABLE IF NOT EXISTS applications (
                                            application_id BIGSERIAL PRIMARY KEY,
                                            full_name      TEXT        NOT NULL,
                                            phone          TEXT        NOT NULL,
                                            description    TEXT,
                                            status         TEXT        NOT NULL DEFAULT 'new', -- new, reviewing, accepted, rejected
                                            reviewed_by    BIGINT      REFERENCES employee(employee_id),
    case_id        BIGINT      REFERENCES cases(case_id), -- заполняется после конвертации
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_applications_status     ON applications(status);
CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at);