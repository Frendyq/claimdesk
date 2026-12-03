import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCasesListQuery, EMPTY_STAFF_CASE_FILTERS } from './case-list-filters.js';

test('фильтры списка дел корректно собирают запросы с телефоном клиента', async (t) => {
  await t.test('пустые поля не попадают в query string', () => {
    const query = buildCasesListQuery({
      page: 1,
      limit: 5,
      tab: 0,
      filters: EMPTY_STAFF_CASE_FILTERS,
      search: '',
    });

    assert.equal(query, 'page=1&limit=5');
  });

  await t.test('телефон клиента, статус и общий поиск сериализуются вместе', () => {
    const query = buildCasesListQuery({
      page: 2,
      limit: 10,
      tab: 6,
      filters: {
        ...EMPTY_STAFF_CASE_FILTERS,
        lawyer_id: '7',
        client_phone: ' +7 (777) 123-45-67 ',
      },
      search: '  KZ-2026-001  ',
    });

    assert.equal(
      query,
      'page=2&limit=10&status_id=6&lawyer_id=7&client_phone=%2B7+%28777%29+123-45-67&q=KZ-2026-001',
    );
  });
});
