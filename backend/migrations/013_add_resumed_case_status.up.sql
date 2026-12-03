INSERT INTO case_status (name, code)
VALUES ('Возобновлено', 'resumed')
ON CONFLICT (code) DO NOTHING;

INSERT INTO stage (name, code, sort_order)
VALUES ('Дело возобновлено', 'case_resumed', 22)
ON CONFLICT (code) DO NOTHING;
