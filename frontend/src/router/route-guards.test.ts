import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePostLoginPath, resolveStaffRouteDecision } from './route-guards.js';

// =========================================================
// --- ТЕСТ 1: Защита staff-роутов ---
// Проверяем, что гостей отправляем логиниться, а клиента не пускаем в staff.
// =========================================================
test('guard staff-маршрута корректно выбирает логин, редирект и доступ', async (t) => {
  await t.test('неавторизованных пользователей отправляем на логин с текущим url', () => {
    assert.deepEqual(
      resolveStaffRouteDecision({
        authenticated: false,
        isStaff: false,
        allowClient: false,
        currentUrl: 'http://localhost:5173/staff/cases/7',
        homePath: '/client/cabinet',
      }),
      {
        type: 'login',
        redirectUri: 'http://localhost:5173/staff/cases/7',
      },
    );
  });

  await t.test('клиента редиректим со staff-страницы', () => {
    assert.deepEqual(
      resolveStaffRouteDecision({
        authenticated: true,
        isStaff: false,
        allowClient: false,
        currentUrl: 'http://localhost:5173/staff/dashboard',
        homePath: '/client/cabinet',
      }),
      {
        type: 'redirect',
        to: '/client/cabinet',
      },
    );
  });

  await t.test('allowClient открывает общие защищённые роуты для кабинета клиента', () => {
    assert.deepEqual(
      resolveStaffRouteDecision({
        authenticated: true,
        isStaff: false,
        allowClient: true,
        currentUrl: 'http://localhost:5173/client/profile',
        homePath: '/client/cabinet',
      }),
      {
        type: 'allow',
      },
    );
  });
});

// =========================================================
// --- ТЕСТ 2: Пост-логин навигация ---
// После входа пользователь должен улететь в свой кабинет, а не в пустоту.
// =========================================================
test('post-login редирект выбирает правильную стартовую страницу', () => {
  assert.equal(resolvePostLoginPath({ authenticated: false, homePath: '/staff/dashboard' }), '/');
  assert.equal(resolvePostLoginPath({ authenticated: true, homePath: '/staff/dashboard' }), '/staff/dashboard');
  assert.equal(resolvePostLoginPath({ authenticated: true, homePath: '/client/cabinet' }), '/client/cabinet');
});
