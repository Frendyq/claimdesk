-- 1. Удаляем возможные дубликаты или старые версии индекса (с разными именами)
ALTER TABLE case_participant DROP CONSTRAINT IF EXISTS uq_case_participant_status;
ALTER TABLE case_participant DROP CONSTRAINT IF EXISTS case_participant_case_id_participant_status_key;

-- 2. Создаем один ЧИСТЫЙ и понятный индекс для нашего UPSERT
-- Он гарантирует: 1 Дело = 1 Виновник + 1 Потерпевший.
ALTER TABLE case_participant 
    ADD CONSTRAINT uq_case_participant_status UNIQUE (case_id, participant_status);