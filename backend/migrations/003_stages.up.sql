-- Справочник этапов (21 этап из Excel "ЭТАПЫ ПРОВЕДЕНИЯ ДЕЛА")
CREATE TABLE IF NOT EXISTS stage (
                                     stage_id   BIGSERIAL PRIMARY KEY,
                                     sort_order INT  NOT NULL UNIQUE,
                                     name       TEXT NOT NULL,
                                     code       TEXT NOT NULL UNIQUE
);

INSERT INTO stage (sort_order, name, code) VALUES
                                               (1,  'Сбор документов дела',                'collect_docs'),
                                               (2,  'Подача заявления в СК',               'submit_claim'),
                                               (3,  'Осмотр и оценка ущерба',              'damage_assessment'),
                                               (4,  'Получение акта оценки',               'get_assessment_report'),
                                               (5,  'Направление претензии в СК',          'send_complaint'),
                                               (6,  'Ответ страховой компании',            'insurer_response'),
                                               (7,  'Переговоры со СК',                    'negotiations'),
                                               (8,  'Повторная оценка / рецензия',         'review_assessment'),
                                               (9,  'Подготовка досудебной претензии',     'pre_court_claim'),
                                               (10, 'Ответ на досудебную претензию',       'pre_court_response'),
                                               (11, 'Принятие решения о суде',             'decision_to_sue'),
                                               (12, 'Составление искового заявления',      'draft_lawsuit'),
                                               (13, 'Подача иска в суд',                   'file_lawsuit'),
                                               (14, 'Судебное заседание 1',                'hearing_1'),
                                               (15, 'Судебное заседание 2',                'hearing_2'),
                                               (16, 'Судебное заседание 3',                'hearing_3'),
                                               (17, 'Решение суда',                        'court_decision'),
                                               (18, 'Апелляция (при необходимости)',       'appeal'),
                                               (19, 'Исполнительное производство',         'enforcement'),
                                               (20, 'Получение выплаты',                   'payment_received'),
                                               (21, 'Дело закрыто',                        'case_closed')
    ON CONFLICT (code) DO NOTHING;

-- Журнал прохождения этапов
CREATE TABLE IF NOT EXISTS case_stage_update (
                                                 update_id  BIGSERIAL PRIMARY KEY,
                                                 case_id    BIGINT      NOT NULL REFERENCES cases(case_id) ON DELETE CASCADE,
    stage_id   BIGINT      NOT NULL REFERENCES stage(stage_id),
    event_date DATE,
    note       TEXT,
    created_by BIGINT      REFERENCES employee(employee_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

CREATE INDEX IF NOT EXISTS idx_stage_update_case ON case_stage_update(case_id);