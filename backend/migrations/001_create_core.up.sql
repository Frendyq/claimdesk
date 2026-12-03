-- Офисы/филиалы
CREATE TABLE IF NOT EXISTS office (
                                      office_id  BIGSERIAL PRIMARY KEY,
                                      name       TEXT        NOT NULL,
                                      city       TEXT,
                                      is_deleted BOOLEAN     NOT NULL DEFAULT FALSE
);

-- Сотрудники
CREATE TABLE IF NOT EXISTS employee (
                                        employee_id        BIGSERIAL PRIMARY KEY,
                                        keycloak_user_id   TEXT        UNIQUE,
                                        full_name          TEXT        NOT NULL,
                                        role               TEXT        NOT NULL DEFAULT 'consultant',
                                        office_id          BIGINT      REFERENCES office(office_id),
    email              TEXT,
    is_deleted         BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at      TIMESTAMPTZ
    );

-- Клиенты
CREATE TABLE IF NOT EXISTS client (
                                      client_id          BIGSERIAL PRIMARY KEY,
                                      keycloak_user_id   TEXT        UNIQUE,
                                      full_name          TEXT        NOT NULL,
                                      phone              TEXT,
                                      iin                TEXT,
                                      is_deleted         BOOLEAN     NOT NULL DEFAULT FALSE,
                                      created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at      TIMESTAMPTZ
    );