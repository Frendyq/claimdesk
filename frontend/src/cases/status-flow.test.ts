import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CASE_STATUS_IDS,
  canArchiveCase,
  getAllowedCaseStatusOptions,
  isArchivedCase,
  resolveCaseStatusKey,
} from './status-flow.js';

test('статусный flow дел отражает новые ограничения и переходы', async (t) => {
  await t.test('статус resumed корректно определяется по id', () => {
    assert.equal(resolveCaseStatusKey(CASE_STATUS_IDS.resumed), 'resumed');
  });

  await t.test('в архив можно перевести только закрытое дело и только руководителю', () => {
    assert.equal(canArchiveCase(CASE_STATUS_IDS.closed, true), true);
    assert.equal(canArchiveCase(CASE_STATUS_IDS.closed, false), false);
    assert.equal(canArchiveCase(CASE_STATUS_IDS.active, true), false);
  });

  await t.test('архивное дело можно только возобновить', () => {
    const options = getAllowedCaseStatusOptions(CASE_STATUS_IDS.archived, false);
    assert.deepEqual(options.map((option) => option.key), ['resumed']);
  });

  await t.test('возобновленное дело можно снова закрыть или приостановить', () => {
    const options = getAllowedCaseStatusOptions(CASE_STATUS_IDS.resumed, false);
    assert.deepEqual(options.map((option) => option.key), ['suspended', 'closed']);
  });

  await t.test('архивный статус определяется отдельным предикатом', () => {
    assert.equal(isArchivedCase(CASE_STATUS_IDS.archived), true);
    assert.equal(isArchivedCase(CASE_STATUS_IDS.resumed), false);
  });
});
