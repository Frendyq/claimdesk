import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildClientPayload,
  buildParticipantPayload,
  createEmptyClientForm,
  normalizeClientDirectoryResponse,
  resolveParticipantOrder,
  resolveSelectedClient,
  shouldDisableClientFields,
  syncClientFormWithDirectory,
} from './client-form-utils.js';

// =========================================================
// --- ТЕСТ 1: Выбор клиента и защита от мусорных данных ---
// Проверяем, что модалка не ломается на кривом API-ответе и умеет
// восстанавливать выбранного клиента из формы.
// =========================================================
test('хелперы модалки клиента нормализуют справочник и восстанавливают выбор', async (t) => {
  await t.test('ответ справочника сохраняет только валидные строки клиентов', () => {
    const clients = normalizeClientDirectoryResponse([
      { client_id: 7, full_name: 'Иван Иванов' },
      null,
      { client_id: 'broken-id' },
    ]);

    assert.equal(clients.length, 1);
    assert.equal(clients[0]?.client_id, 7);
  });

  await t.test('выбранный клиент берётся из справочника, а не из устаревшего снимка формы', () => {
    const selected = resolveSelectedClient(
      7,
      [
        {
          client_id: 7,
          full_name: 'Иван Иванов',
          phone: '+7 777 000 0000',
          iin: '123456789012',
          email: 'ivan@example.com',
          vehicle_info: 'Toyota Camry',
          vehicle_location: '001 AAA 01',
          has_account: true,
        },
      ],
      {
        client_id: 7,
        full_name: 'Старое имя',
      },
    );

    assert.equal(selected?.full_name, 'Иван Иванов');
    assert.equal(selected?.has_account, true);
  });

  await t.test('снимок формы используется, если клиента нет в текущем списке', () => {
    const selected = resolveSelectedClient(
      9,
      [],
      {
        client_id: 9,
        full_name: 'Ручной клиент',
        phone: '  +7 701 111 1111 ',
        iin: null,
        email: undefined,
        vehicle_info: 'Honda',
        vehicle_location: '777 AAA 01',
        has_account: false,
      },
    );

    assert.equal(selected?.full_name, 'Ручной клиент');
    assert.equal(selected?.phone, '+7 701 111 1111');
    assert.equal(selected?.has_account, false);
  });
});

// =========================================================
// --- ТЕСТ 2: Сборка формы и payload ---
// Здесь ловим сценарии сохранения клиента и участника дела.
// =========================================================
test('хелперы модалки клиента стабильно собирают форму и payload', async (t) => {
  await t.test('пустая форма пересоздаётся как свежий чистый объект', () => {
    const first = createEmptyClientForm();
    first.full_name = 'Temporary';
    const second = createEmptyClientForm();

    assert.equal(second.full_name, '');
    assert.notEqual(first, second);
  });

  await t.test('syncClientFormWithDirectory копирует поля клиента без искажений', () => {
    const form = syncClientFormWithDirectory({
      client_id: 11,
      full_name: 'Павел Петров',
      phone: '+7 700 123 4567',
      iin: '111111111111',
      email: 'pavel@example.com',
      vehicle_info: 'Kia Rio',
      vehicle_location: '100 KZT 01',
      has_account: true,
    });

    assert.deepEqual(form, {
      client_id: 11,
      full_name: 'Павел Петров',
      phone: '+7 700 123 4567',
      iin: '111111111111',
      email: 'pavel@example.com',
      vehicle_info: 'Kia Rio',
      vehicle_location: '100 KZT 01',
      has_account: true,
    });
  });

  await t.test('payload клиента обрезает пустые значения, а payload участника раскладывает поля корректно', () => {
    const clientPayload = buildClientPayload({
      full_name: '  Иван Иванов  ',
      phone: ' +7 777 000 0000 ',
      iin: undefined,
      email: null,
      vehicle_info: '  Toyota Camry ',
      vehicle_location: ' 001 AAA 01 ',
    });

    const participantPayload = buildParticipantPayload(7, 'ВИНОВНИК', clientPayload);

    assert.deepEqual(clientPayload, {
      full_name: 'Иван Иванов',
      phone: '+7 777 000 0000',
      iin: '',
      email: '',
      vehicle_info: 'Toyota Camry',
      vehicle_location: '001 AAA 01',
    });
    assert.equal(participantPayload.client_id, 7);
    assert.equal(participantPayload.participant_order, 'ПЕРВЫЙ');
    assert.equal(participantPayload.owner_name, 'Иван Иванов');
    assert.equal(participantPayload.contact_phone, '+7 777 000 0000');
  });

  await t.test('блокировка полей и порядок участника остаются детерминированными', () => {
    assert.equal(shouldDisableClientFields(false, 7), true);
    assert.equal(shouldDisableClientFields(true, 7), false);
    assert.equal(resolveParticipantOrder(' ВИНОВНИК '), 'ПЕРВЫЙ');
    assert.equal(resolveParticipantOrder('ПОТЕРПЕВШИЙ'), 'ВТОРОЙ');
    assert.equal(resolveParticipantOrder(''), '');
  });
});
