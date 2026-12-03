ALTER TABLE file_objects
    ADD COLUMN IF NOT EXISTS uploaded_client_id BIGINT REFERENCES client(client_id),
    ADD COLUMN IF NOT EXISTS uploader_type TEXT NOT NULL DEFAULT 'staff';

UPDATE file_objects
SET uploader_type = CASE
    WHEN uploaded_client_id IS NOT NULL THEN 'client'
    WHEN uploaded_by IS NULL THEN 'client'
    ELSE 'staff'
END
WHERE uploader_type IS NULL
   OR BTRIM(uploader_type) = ''
   OR uploader_type NOT IN ('staff', 'client');

CREATE INDEX IF NOT EXISTS idx_file_objects_uploaded_client_id ON file_objects(uploaded_client_id);
