ALTER TABLE client
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS vehicle_info TEXT,
    ADD COLUMN IF NOT EXISTS vehicle_location TEXT;

ALTER TABLE case_participant
    ADD COLUMN IF NOT EXISTS client_id BIGINT REFERENCES client(client_id);

CREATE INDEX IF NOT EXISTS idx_case_participant_client ON case_participant(client_id);
