-- Объекты файлов в MinIO
CREATE TABLE IF NOT EXISTS file_objects (
                                            file_id           BIGSERIAL PRIMARY KEY,
                                            bucket            TEXT        NOT NULL,
                                            object_key        TEXT        NOT NULL,
                                            original_filename TEXT        NOT NULL,
                                            content_type      TEXT,
                                            size_bytes        BIGINT,
                                            uploaded_by       BIGINT      REFERENCES employee(employee_id),
    uploaded_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(bucket, object_key)
    );

-- Привязка файлов к бизнес-объектам
CREATE TABLE IF NOT EXISTS file_links (
                                          link_id     BIGSERIAL PRIMARY KEY,
                                          file_id     BIGINT NOT NULL REFERENCES file_objects(file_id) ON DELETE CASCADE,
    entity_type TEXT   NOT NULL, -- 'case', 'application', 'client'
    entity_id   BIGINT NOT NULL,
    doc_type    TEXT,             -- ФОТО_ДТП, ПОСТАНОВЛЕНИЕ, ДОВЕРЕННОСТЬ, АКТ_ОЦЕНКИ, ...
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_file_links_entity ON file_links(entity_type, entity_id);