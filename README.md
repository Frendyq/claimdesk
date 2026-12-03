# ClaimDesk

CRM для юридической компании, которая ведёт страховые дела клиентов после ДТП: публичная заявка, CRM для сотрудников, кабинет клиента и генерация документов. Проект делала команда из трёх разработчиков.

> Это публичная копия кода без истории коммитов. Секреты, адреса тестовых стендов и реальные контакты компании заменены на заглушки, настоящих данных клиентов в репозитории нет. Исходный репозиторий закрыт.

## Мой вклад (Ташмит Мусаев)

- Авторизация через Keycloak (OAuth2), JWT-middleware и синхронизация профиля пользователя.
- Миграции PostgreSQL и основные модули backend на Go: заявки, дела, этапы, участники дела.
- Генерация PDF-документов по делу (претензии и заявления через chromedp) и вынос печати в отдельный print-service.
- Кабинет клиента: вход, профиль, список дел, документы; мобильные страницы для клиента.
- Unit-тесты frontend (авторизация, API, формы), тестовая стадия CI, Docker-настройка, документация.

Репозиторий содержит три основных сервиса:

- `frontend` - React/Vite приложение с публичным лендингом, формой заявки, CRM для сотрудников и кабинетом клиента.
- `backend` - Go API с бизнес-логикой, авторизацией через Keycloak, миграциями БД, аналитикой, файлами и печатью документов.
- `print-service` - отдельный Go-сервис генерации PDF по данным дела.

## Архитектура

```text
frontend (5173)
  -> backend API (8081)
       -> PostgreSQL
       -> Keycloak
       -> S3-compatible storage
       -> print-service (8082)

print-service (8082)
  -> PostgreSQL
  -> headless-shell / chromedp
```

## Что умеет система

- Публичная заявка на юридическую помощь без авторизации.
- Очередь входящих заявок и их конвертация в дела.
- CRM для сотрудников: дела, статусы, этапы, участники ДТП, документы, журналы действий, аналитика, офисы и сотрудники.
- Кабинет клиента: профиль, список дел, просмотр деталей и документов.
- Генерация PDF-претензий и заявлений по делу через отдельный сервис печати.

## Структура репозитория

```text
.
|-- backend/
|   |-- cmd/api
|   |-- internal/
|   `-- migrations/
|-- frontend/
|   |-- src/
|   `-- scripts/
|-- print-service/
|   |-- cmd/main
|   `-- internal/print/
|-- docker-compose.yml
`-- .gitlab-ci.yml
```

## Быстрый старт через Docker Compose

`docker-compose.yml` поднимает:

- `keycloak` на `http://localhost:8080`
- `api` на `http://localhost:8081`
- `print-service` на `http://localhost:8082`
- `frontend` на `http://localhost:5173`

Команда запуска:

```bash
docker compose up --build
```

Важно:

- PostgreSQL в compose не поднимается. И `backend`, и `print-service`, и сам Keycloak ожидают внешнюю БД через переменные окружения.
- Корневой `.env` обязателен для локального запуска `api`, `print-service` и `keycloak` через compose.
- S3-compatible storage тоже внешний и должен быть настроен отдельно.

## Переменные окружения

Минимально для compose нужно подготовить корневой `.env` со значениями вида:

```env
DB_DSN=postgres://user:password@host:5432/dbname?sslmode=require

KC_DB_JDBC_URL=jdbc:postgresql://host:5432/keycloak
KC_DB_USER=keycloak_user
KC_DB_PASS=keycloak_password

KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=claimdesk
KEYCLOAK_CLIENT_ID=claimdesk-api
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=change-me
KEYCLOAK_ADMIN_SECRET=change-me

S3_BUCKET=claimdesk-files
S3_ACCESS_KEY=change-me
S3_SECRET_KEY=change-me
S3_ENDPOINT=storage.yandexcloud.net
S3_REGION=ru-central1
```

Подробности по каждому сервису вынесены в:

- `backend/README.md`
- `frontend/README.md`
- `print-service/README.md`

## Локальная разработка без Docker

### Backend

```bash
cd backend
go run ./cmd/api
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Print-service

```bash
cd print-service
go run ./cmd/main
```

## Тесты

### Backend

```bash
cd backend
go test ./...
```

### Frontend

```bash
cd frontend
npm test
```

Во frontend используется лёгкий набор тестов на `node:test`, который покрывает хелперы авторизации, route guards, API utilities и часть CRM-логики.

## CI/CD

В `.gitlab-ci.yml` сейчас есть:

- `test-backend` с `go test -v ./...`
- `test-frontend` с `npm ci && npm test`
- `deploy-backend` и `deploy-print`, которые деплоят подпапки в Hugging Face Spaces через `git subtree`

Отдельного автоматического deploy job для frontend в этом репозитории нет.

## Полезные ссылки

- Swagger API: `http://localhost:8081/swagger/index.html`
- Backend healthcheck: `http://localhost:8081/health`
- Print-service healthcheck: `http://localhost:8082/health`

## Известные нюансы

- Backend migration runner применяет только файлы с суффиксом `*.up.sql`.
- Для локальной работы frontend с отдельного origin может потребоваться добавить `http://localhost:5173` в backend CORS allowlist.
- README в `backend` и `print-service` одновременно служат документацией и metadata для Hugging Face, поэтому front matter там нужно сохранять.
