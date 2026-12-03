import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildApiUrl,
  createBearerHeaders,
  createJsonHeaders,
  createJsonRequestInit,
  createPublicJsonRequestInit,
  createPublicMultipartRequestInit,
  createUploadRequestInit,
  DEFAULT_API_BASE,
  getApiBaseUrl,
  handleApiResponse,
  handleBlobResponse,
} from './api-utils.js';

test('api-хелперы корректно собирают параметры запроса', async (t) => {
  await t.test('base api откатывается на localhost, если env пустой', () => {
    assert.equal(getApiBaseUrl(undefined), DEFAULT_API_BASE);
    assert.equal(getApiBaseUrl('  https://api.example.com  '), 'https://api.example.com');
    assert.equal(buildApiUrl('https://api.example.com', '/cases'), 'https://api.example.com/cases');
  });

  await t.test('json-заголовки сохраняют bearer и content type', () => {
    assert.deepEqual(createBearerHeaders('abc-token'), { Authorization: 'Bearer abc-token' });
    assert.deepEqual(createJsonHeaders(null), {
      Authorization: 'Bearer ',
      'Content-Type': 'application/json',
    });
  });

  await t.test('json request init сериализует body при наличии данных', () => {
    const init = createJsonRequestInit('PATCH', 'abc-token', { status: 'active' });
    assert.equal(init.method, 'PATCH');
    assert.equal(init.body, JSON.stringify({ status: 'active' }));
    assert.deepEqual(init.headers, {
      Authorization: 'Bearer abc-token',
      'Content-Type': 'application/json',
    });
  });

  await t.test('upload request использует multipart form data с document и doc_type', () => {
    const file = new File(['hello'], 'claim.pdf', { type: 'application/pdf' });
    const init = createUploadRequestInit('abc-token', file, 'passport');
    const body = init.body as FormData;
    const uploaded = body.get('document');

    assert.equal(init.method, 'POST');
    assert.deepEqual(init.headers, { Authorization: 'Bearer abc-token' });
    assert(uploaded instanceof File);
    assert.equal(uploaded.name, 'claim.pdf');
    assert.equal(body.get('doc_type'), 'passport');
  });

  await t.test('public post init остаётся анонимным и json-ориентированным', () => {
    const init = createPublicJsonRequestInit({ phone: '+7 777 000 0000' });
    assert.equal(init.method, 'POST');
    assert.equal(init.body, JSON.stringify({ phone: '+7 777 000 0000' }));
    assert.deepEqual(init.headers, { 'Content-Type': 'application/json' });
  });

  await t.test('public multipart init собирает текстовые поля и список файлов', () => {
    const first = new File(['first'], 'passport.pdf', { type: 'application/pdf' });
    const second = new File(['second'], 'photo.jpg', { type: 'image/jpeg' });
    const init = createPublicMultipartRequestInit(
      {
        full_name: 'Иван Иванов',
        phone: '+7 777 000 0000',
        description: 'Описание ситуации',
      },
      [first, second],
    );
    const body = init.body as FormData;
    const uploaded = body.getAll('documents');

    assert.equal(init.method, 'POST');
    assert.equal(body.get('full_name'), 'Иван Иванов');
    assert.equal(body.get('phone'), '+7 777 000 0000');
    assert.equal(body.get('description'), 'Описание ситуации');
    assert.equal(uploaded.length, 2);
    assert(uploaded[0] instanceof File);
    assert(uploaded[1] instanceof File);
    assert.equal((uploaded[0] as File).name, 'passport.pdf');
    assert.equal((uploaded[1] as File).name, 'photo.jpg');
  });
});

test('api-хелперы корректно разбирают успешные ответы и бросают ошибки', async (t) => {
  await t.test('json-ответ возвращает payload или null для 204', async () => {
    const created = await handleApiResponse(
      new Response(JSON.stringify({ case_id: 7 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const empty = await handleApiResponse(new Response(null, { status: 204 }));

    assert.deepEqual(created, { case_id: 7 });
    assert.equal(empty, null);
  });

  await t.test('json-ответ бросает ошибку со статусом и сообщением', async () => {
    await assert.rejects(
      () => handleApiResponse(new Response('forbidden', { status: 403 })),
      /403: forbidden/,
    );
  });

  await t.test('blob-ответ возвращает blob и поднимает backend-ошибки', async () => {
    const blob = await handleBlobResponse(new Response('pdf-content', { status: 200 }));
    assert.equal(await blob.text(), 'pdf-content');

    await assert.rejects(
      () => handleBlobResponse(new Response('broken', { status: 500 })),
      /500: broken/,
    );
  });
});
