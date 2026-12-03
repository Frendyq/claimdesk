import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeStatusKey, resolveStatusBadgeConfig } from './status-badge-config.js';

test('конфиг статусного бейджа корректно разрешает пресеты и fallback-значения', async (t) => {
  await t.test('ключ статуса нормализуется перед поиском', () => {
    assert.equal(normalizeStatusKey(' Active '), 'active');
  });

  await t.test('статус accepted сохраняет палитру и поддерживает кастомный label', () => {
    const config = resolveStatusBadgeConfig('accepted', 'Выиграно');
    assert.match(config.wrap, /emerald/);
    assert.match(config.dot, /emerald/);
    assert.equal(config.text, 'Выиграно');
    assert.equal(config.pulse, undefined);
  });

  await t.test('статус active включает анимацию пульсации', () => {
    const config = resolveStatusBadgeConfig(' active ');
    assert.equal(config.text, 'В работе');
    assert.equal(config.pulse, true);
    assert.match(config.wrap, /violet/);
  });

  await t.test('статус resumed показывает возобновлённое дело', () => {
    const config = resolveStatusBadgeConfig('resumed');
    assert.equal(config.text, 'Возобновлено');
    assert.equal(config.pulse, true);
    assert.match(config.wrap, /cyan/);
  });

  await t.test('неизвестный статус откатывается к безопасному нейтральному бейджу', () => {
    const config = resolveStatusBadgeConfig('mystery-status');
    assert.equal(config.text, 'Неизвестно');
    assert.match(config.wrap, /slate/);
    assert.match(config.dot, /slate/);
  });
});
