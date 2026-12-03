# ClaimDesk Frontend

`frontend` - это React-приложение для трёх пользовательских контуров проекта:

- публичный лендинг и форма заявки;
- CRM сотрудников;
- кабинет клиента.

## Стек

- React 19
- TypeScript
- Vite 7
- React Router 7
- Tailwind CSS 4
- Framer Motion
- Keycloak JS

## Точка входа

- `src/main.tsx`
- `src/App.tsx`
- `src/router/index.tsx`

## Основные разделы приложения

### Public

- `/` - лендинг
- `/apply` - публичная форма заявки
- `/success` - экран успешной отправки
- `/auth/redirect` - возврат после логина через Keycloak

### Client

- `/client/cabinet` - список дел клиента
- `/client/cases/:id` - детальная страница дела
- `/client/profile` - профиль клиента

### Staff

- `/staff/dashboard` - дашборд и аналитика
- `/staff/queue` - очередь входящих заявок
- `/staff/cases` - реестр дел
- `/staff/cases/new` - создание дела
- `/staff/cases/:id` - карточка дела
- `/staff/users` - управление сотрудниками

## Ключевые модули

- `src/services/api.ts` - клиент для backend API
- `src/auth/roles.ts` - определение ролей и маршрутов после логина
- `src/router/StaffRoute.tsx` - guard защищённых страниц
- `src/contexts/DictionaryContext.tsx` - кеш справочников
- `src/pages/staff/CaseDetail/` - экран сопровождения дела

## Переменные окружения

Приложение читает Vite env variables:

```env
VITE_API_URL=http://localhost:8081
VITE_KEYCLOAK_URL=http://localhost:8080
VITE_KEYCLOAK_REALM=claimdesk
VITE_KEYCLOAK_CLIENT_ID=claimdesk-api
```

Фоллбеки из кода:

- `VITE_API_URL` по умолчанию `http://localhost:8081`
- `VITE_KEYCLOAK_URL` по умолчанию указывает на удалённый endpoint, поэтому для локальной разработки его лучше задавать явно
- `VITE_KEYCLOAK_REALM` по умолчанию `claimdesk`
- `VITE_KEYCLOAK_CLIENT_ID` по умолчанию `claimdesk-api`

## Команды

Установка зависимостей:

```bash
npm install
```

Локальная разработка:

```bash
npm run dev
```

Production build:

```bash
npm run build
```

Предпросмотр production build:

```bash
npm run preview
```

Линтер:

```bash
npm run lint
```

Тесты:

```bash
npm test
```

## Как устроены тесты

Во frontend нет отдельного browser runner. Текущий набор тестов сделан лёгким и быстрым:

- тесты пишутся на `node:test`;
- компиляция идёт через `tsconfig.tests.json`;
- собранные тесты складываются в `.test-dist`;
- часть React-компонентов проверяется через `react-dom/server`.

Текущим набором покрыты:

- хелперы ролей и доступа;
- route guards;
- API utilities;
- конфиг статусных бейджей;
- логика модалки клиента;
- SSR-рендер `StatusBadge` и `SelectedClient`.

Основные тестовые файлы:

- `src/auth/role-utils.test.ts`
- `src/router/route-guards.test.ts`
- `src/services/api-utils.test.ts`
- `src/components/StatusBadge.test.tsx`
- `src/pages/staff/CaseDetail/ClientCaseModal/client-form-utils.test.ts`

## Локальная интеграция с backend

Для нормальной локальной работы frontend должны совпасть три вещи:

- `VITE_API_URL` указывает на локальный backend;
- `VITE_KEYCLOAK_URL` указывает на локальный Keycloak;
- backend CORS разрешает origin, с которого открывается frontend.

Если frontend открыт на `http://localhost:5173`, а backend не разрешает этот origin, браузер заблокирует запросы ещё до бизнес-логики.

## Docker

Локальный контейнер собирается из `Dockerfile` и запускает development server:

```bash
npm run dev -- --host
```

Это dev-сценарий, а не production static hosting.

## Что обновлять вместе с кодом

- если меняются маршруты - обновляй список страниц в этом README;
- если добавляются env variables - дополняй раздел конфигурации;
- если расширяется тестовый набор - обновляй раздел о тестах.
