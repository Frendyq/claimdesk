import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractRoles,
  getAuthorizedHomePathForRoles,
  hasRole,
  isClientSession,
  isStaffRoles,
  normalizeRole,
} from './role-utils.js';

// =========================================================
// --- ТЕСТ 1: Нормализация ролей ---
// Проверяем, что мусор в токене не ломает доступы.
// =========================================================
test('хелперы ролей корректно нормализуют и извлекают права доступа', async (t) => {
  await t.test('normalizeRole обрезает пробелы и приводит строку к нижнему регистру', () => {
    assert.equal(normalizeRole(' Admin '), 'admin');
    assert.equal(normalizeRole(''), null);
    assert.equal(normalizeRole(42), null);
  });

  await t.test('extractRoles объединяет realm и resource роли без дублей', () => {
    const roles = extractRoles({
      realm_access: { roles: ['Chief', 'lawyer', ''] },
      resource_access: {
        frontend: { roles: ['LAWYER', 'client'] },
        backend: { roles: ['admin', null] },
      },
    });

    assert.deepEqual(roles, ['chief', 'lawyer', 'client', 'admin']);
  });
});

// =========================================================
// --- ТЕСТ 2: Разделение staff/client доступа ---
// Критично, чтобы клиент не притворился сотрудником и наоборот.
// =========================================================
test('хелперы ролей корректно разделяют staff- и client-сессии', async (t) => {
  await t.test('hasRole сравнивает уже нормализованные значения', () => {
    assert.equal(hasRole(['chief', 'lawyer'], ' Lawyer '), true);
    assert.equal(hasRole(['chief', 'lawyer'], 'consultant'), false);
  });

  await t.test('staff-роли ведут на staff dashboard', () => {
    assert.equal(isStaffRoles(['client']), false);
    assert.equal(isStaffRoles(['consultant']), true);
    assert.equal(getAuthorizedHomePathForRoles(['admin']), '/staff/dashboard');
  });

  await t.test('client-сессия требует авторизацию и отсутствие staff-ролей', () => {
    assert.equal(isClientSession(true, ['client']), true);
    assert.equal(isClientSession(true, ['lawyer']), false);
    assert.equal(isClientSession(false, ['client']), false);
    assert.equal(getAuthorizedHomePathForRoles(['client']), '/client/cabinet');
  });
});
