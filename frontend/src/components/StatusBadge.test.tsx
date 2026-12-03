import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import StatusBadge from './StatusBadge.js';

test('StatusBadge рендерит правильную подпись и индикатор активного статуса', async (t) => {
  await t.test('кастомный label переопределяет текст пресета', () => {
    const html = renderToStaticMarkup(<StatusBadge status="accepted" label="Выиграно" />);
    assert.match(html, /Выиграно/);
    assert.match(html, /emerald/);
  });

  await t.test('статус active рендерит классы индикатора пульсации', () => {
    const html = renderToStaticMarkup(<StatusBadge status="active" />);
    assert.match(html, /animate-ping/);
    assert.match(html, /В работе/);
  });

  await t.test('неизвестный статус использует нейтральную подпись', () => {
    const html = renderToStaticMarkup(<StatusBadge status="unexpected" />);
    assert.match(html, /Неизвестно/);
  });
});
