CREATE TABLE IF NOT EXISTS acceleration_assignment (
                                                       acceleration_id BIGSERIAL PRIMARY KEY,
                                                       case_id         BIGINT      NOT NULL REFERENCES cases(case_id) ON DELETE CASCADE,
    employee_id     BIGINT      REFERENCES employee(employee_id),
    start_date      DATE,
    close_date      DATE,
    duration_days   INT,
    status_text     TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_acceleration_case ON acceleration_assignment(case_id);