-- 1. Спасаем авторизацию (ускорит ЛЮБОЙ запрос, где нужен getActorID или проверка клиента)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_employee_keycloak ON employee(keycloak_user_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_client_keycloak ON client(keycloak_user_id);

-- 2. Ускоряем фильтры в списке дел (List Cases)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cases_status ON cases(case_status_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cases_lawyer ON cases(lawyer_employee_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_cases_insurance ON cases(insurance_company_id);

-- 3. Ускоряем подгрузку связей ( конкретное дело)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_case_logs_case ON case_logs(case_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_case_participant_case ON case_participant(case_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_case_stage_update_case ON case_stage_update(case_id);

-- 4. Ускоряем поиск файлов (полиморфная связь)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_file_links_entity ON file_links(entity_type, entity_id);