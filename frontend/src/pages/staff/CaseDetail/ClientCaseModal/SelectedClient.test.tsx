import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import SelectedClient from './SelectedClient.js';

// =========================================================
// --- ТЕСТ 1: Рендер выбранного клиента ---
// Проверяем и пустое состояние, и карточку клиента с бейджами.
// =========================================================
test('SelectedClient корректно рендерит пустое и заполненное состояния', async (t) => {
  await t.test('пустое состояние показывает нейтральную карточку выбора', () => {
    const html = renderToStaticMarkup(<SelectedClient client={null} />);
    assert.match(html, /border-dashed border-slate-200/);
    assert.match(html, /text-center/);
  });

  await t.test('карточка выбранного клиента показывает данные и бейдж кабинета', () => {
    const html = renderToStaticMarkup(
      <SelectedClient
        client={{
          client_id: 7,
          full_name: 'Иван Иванов',
          phone: '+7 777 000 0000',
          iin: '123456789012',
          email: 'ivan@example.com',
          vehicle_info: 'Toyota Camry',
          vehicle_location: '001 AAA 01',
          has_account: true,
        }}
      />,
    );

    assert.match(html, /Иван Иванов/);
    assert.match(html, /123456789012/);
    assert.match(html, /bg-emerald-50 border-emerald-100 text-emerald-600/);
  });

  await t.test('ручной клиент использует fallback-бейдж и пустые маркеры', () => {
    const html = renderToStaticMarkup(
      <SelectedClient
        client={{
          client_id: 9,
          full_name: 'Ручной клиент',
          phone: '',
          iin: '',
          email: '',
          vehicle_info: '',
          vehicle_location: '',
          has_account: false,
        }}
      />,
    );

    assert.match(html, /Ручной клиент/);
    assert.match(html, /bg-white border-slate-200 text-slate-500/);
  });
});
