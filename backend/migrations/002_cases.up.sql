-- Страховые компании
CREATE TABLE IF NOT EXISTS insurance_company (
                                                 insurance_company_id BIGSERIAL PRIMARY KEY,
                                                 name                 TEXT NOT NULL UNIQUE
);

-- Справочник статусов дела
CREATE TABLE IF NOT EXISTS case_status (
                                           case_status_id BIGSERIAL PRIMARY KEY,
                                           name           TEXT NOT NULL,
                                           code           TEXT NOT NULL UNIQUE  -- new, active, suspended, closed, archived
);

INSERT INTO case_status (name, code) VALUES
                                         ('Новое',       'new'),
                                         ('В работе',    'active'),
                                         ('Приостановлено', 'suspended'),
                                         ('Закрыто',     'closed'),
                                         ('Архив',       'archived')
    ON CONFLICT (code) DO NOTHING;

-- Основная таблица дел
CREATE TABLE IF NOT EXISTS cases (
                                     case_id               BIGSERIAL PRIMARY KEY,
                                     case_number           VARCHAR(50) UNIQUE,
    service_percentage    NUMERIC(5,2),
    district              TEXT,
    case_type             TEXT,
    accident_location     TEXT,
    accident_datetime     TIMESTAMPTZ,
    client_id             BIGINT      REFERENCES client(client_id),
    case_status_id        BIGINT      NOT NULL REFERENCES case_status(case_status_id),
    lawyer_employee_id    BIGINT      REFERENCES employee(employee_id),
    office_id             BIGINT      REFERENCES office(office_id),
    insurance_company_id  BIGINT      REFERENCES insurance_company(insurance_company_id),
    gai_info              TEXT,
    general_info          TEXT,
    description           TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_cases_status      ON cases(case_status_id);
CREATE INDEX IF NOT EXISTS idx_cases_lawyer      ON cases(lawyer_employee_id);
CREATE INDEX IF NOT EXISTS idx_cases_client      ON cases(client_id);
CREATE INDEX IF NOT EXISTS idx_cases_created_at  ON cases(created_at);

-- Участники ДТП
CREATE TABLE IF NOT EXISTS case_participant (
                                                participant_id    BIGSERIAL PRIMARY KEY,
                                                case_id           BIGINT NOT NULL REFERENCES cases(case_id) ON DELETE CASCADE,
    participant_order TEXT   NOT NULL, -- ПЕРВЫЙ / ВТОРОЙ
    participant_status TEXT,           -- ПОТЕРПЕВШИЙ / ВИНОВНИК
    full_name         TEXT,
    iin               TEXT,
    owner_name        TEXT,
    vehicle_info      TEXT,
    vehicle_location  TEXT,
    contact_phone     TEXT
    );

CREATE INDEX IF NOT EXISTS idx_case_participant_case ON case_participant(case_id);

-- Финансы дела
CREATE TABLE IF NOT EXISTS case_finance (
                                            case_id           BIGINT PRIMARY KEY REFERENCES cases(case_id) ON DELETE CASCADE,
    appraiser         TEXT,
    report_amount     NUMERIC(14,2),
    review_amount     NUMERIC(14,2),
    company_earnings  NUMERIC(14,2),
    payment_recipient TEXT,
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
    );