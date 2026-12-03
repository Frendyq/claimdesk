---
title: ClaimDesk API
emoji: 🛡️
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# ClaimDesk API

`backend` - основной Go-сервис проекта. Он отвечает за бизнес-логику CRM, работу с кейсами и заявками, авторизацию через Keycloak, загрузку файлов, клиентский кабинет, аналитику и интеграцию с сервисом печати PDF.

Этот `README.md` одновременно используется как документация сервиса и как metadata-файл для деплоя в Hugging Face Spaces, поэтому YAML front matter в начале файла нужно сохранять.

## Что делает сервис

- принимает публичные заявки;
- хранит и сопровождает страховые дела после ДТП;
- ведёт статусы, этапы, участников, документы и журнал действий;
- работает с офисами, сотрудниками и клиентскими профилями;
- отдаёт данные для кабинета клиента;
- проксирует печать документов через `print-service`;
- публикует healthcheck, Swagger и метрики.

## Стек

- Go
- Chi
- PostgreSQL через `pgx`
- Keycloak JWT / admin API
- S3-compatible storage
- Prometheus metrics
- Swagger

## Точка входа и структура

- `cmd/api/main.go` - запуск приложения
- `internal/config/` - конфигурация и env
- `internal/httpapi/` - HTTP-роутинг, middleware и wiring
- `internal/<module>/` - бизнес-модули
- `migrations/` - SQL-миграции

Ключевой поток старта:

1. сервис читает `.env`;
2. подключается к PostgreSQL;
3. применяет миграции из `migrations/`;
4. поднимает Keycloak-клиент и остальные зависимости;
5. запускает HTTP API.

## Переменные окружения

Обязательные:

```env
DB_DSN=postgres://user:password@host:5432/dbname?sslmode=require
KEYCLOAK_URL=http://localhost:8080
KEYCLOAK_REALM=claimdesk
KEYCLOAK_CLIENT_ID=claimdesk-api
KEYCLOAK_ADMIN_SECRET=change-me
S3_BUCKET=claimdesk-files
S3_ACCESS_KEY=change-me
S3_SECRET_KEY=change-me
```

Необязательные:

```env
ADDR=:8081
KEYCLOAK_INTERNAL_URL=http://keycloak:8080
S3_ENDPOINT=storage.yandexcloud.net
S3_REGION=ru-central1
PRINT_SERVICE_URL=http://print-service:8082
```

Пояснения:

- `ADDR` по умолчанию `:8081` для локальной разработки;
- для деплоя в Hugging Face Space адрес нужно переопределить на `ADDR=:7860`, потому что front matter у Space настроен на порт `7860`;
- `KEYCLOAK_INTERNAL_URL` нужен, если внутри docker-сети Keycloak доступен не по тому же адресу, что снаружи;
- `PRINT_SERVICE_URL` задаёт адрес внешнего PDF-сервиса;
- S3-настройки используются для хранения файлов и ссылок на документы.

## Локальный запуск

Из папки `backend`:

```bash
go mod download
go run ./cmd/api
```

Swagger после старта доступен по адресу:

```text
http://localhost:8081/swagger/index.html
```

Healthcheck:

```text
http://localhost:8081/health
```

## Docker Compose

В корневом `docker-compose.yml` сервис публикуется как:

- `api` на `http://localhost:8081`

При этом compose не поднимает PostgreSQL. База данных, S3 и большая часть секретов должны быть доступны извне через `.env`.

## Основные группы маршрутов

Сервис сейчас покрывает такие группы API:

- `/health`, `/swagger/*`, `/metrics`
- `/me` и клиентский кабинет
- `/applications`
- `/cases`
- `/stages`
- `/participants`
- `/documents`
- `/analytics`
- `/clients`
- `/offices`
- `/employees`
- `/admin/*`
- маршруты печати, работающие через `print-service`

Актуальную детализацию удобнее смотреть в Swagger и в `internal/httpapi/routes.go`.

## Миграции

Миграции лежат в `migrations/` и применяются автоматически при старте сервиса.

Важно:

- раннер берёт только файлы с суффиксом `*.up.sql`;
- порядок применения определяется лексикографически;
- выполненные миграции записываются в `schema_migrations`.

Практический нюанс: файл `012_add_performance_indexes.up copy.sql` не соответствует шаблону `*.up.sql`, поэтому автоматически применён не будет.

## Тесты

Из папки `backend`:

```bash
go test -v ./...
```

Тесты запускаются и в GitLab CI через job `test-backend`.

## Что держать в актуальном состоянии

- если меняются env variables - обновляй этот README;
- если добавляются новые ключевые route groups - обновляй раздел API;
- если меняется способ запуска или миграций - обновляй разделы локального старта и миграций;
- если сервис продолжает деплоиться в Hugging Face, не удаляй YAML front matter в начале файла.
