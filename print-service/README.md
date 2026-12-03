---
title: Print Service
emoji: 🖨️
colorFrom: purple
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
---

# Print Service

`print-service` - отдельный Go-сервис, который собирает данные по делу из PostgreSQL, подставляет их в HTML-шаблоны и генерирует PDF через headless Chrome.

Этот `README.md` одновременно используется как документация сервиса и как metadata-файл для деплоя в Hugging Face Spaces, поэтому YAML front matter в начале файла нужно сохранять.

## Назначение

Сервис нужен для печати юридических документов по кейсу без нагружения основного API тяжёлой PDF-логикой.

Сейчас он умеет формировать как минимум два вида документов:

- заявление о страховом событии;
- заявление на оценку ущерба.

## Как устроен сервис

- `cmd/main/main.go` - инициализация, роутинг и запуск HTTP-сервера
- `internal/print/service.go` - бизнес-логика генерации PDF
- `internal/print/repository.go` - чтение данных дела из БД
- `internal/print/templates/` - HTML-шаблоны документов

Поток работы:

1. клиент передаёт `case_id` в HTTP endpoint;
2. сервис достаёт данные дела и участников из PostgreSQL;
3. шаблон рендерится в HTML;
4. `chromedp` открывает HTML в headless-браузере;
5. результат возвращается как PDF.

## Переменные окружения

Обязательные:

```env
DB_DSN=postgres://user:password@host:5432/dbname?sslmode=require
```

Необязательные:

```env
ADDR=:7860
ALLOWED_ORIGINS=http://localhost:5173
```

Пояснения:

- `ADDR` по умолчанию `:7860`, что удобно для Hugging Face Spaces;
- `ALLOWED_ORIGINS` ограничивает CORS для внешних вызовов;
- сервис ожидает доступ к той же БД, где хранятся кейсы и участники.

## HTTP endpoints

- `GET /health` - проверка доступности сервиса
- `GET /metrics` - Prometheus metrics
- `GET /print/insurance?case_id=<id>` - PDF заявления о страховом событии
- `GET /print/damage?case_id=<id>` - PDF заявления на оценку ущерба

Если `case_id` отсутствует или по нему не удаётся собрать данные, сервис возвращает ошибку.

## Локальный запуск

Из папки `print-service`:

```bash
go mod download
go run ./cmd/main
```

По умолчанию сервис будет доступен на:

```text
http://localhost:7860
```

Проверка:

```text
http://localhost:7860/health
```

## Docker и headless browser

PDF строится через Chrome DevTools Protocol, поэтому контейнеру нужен доступ к headless Chrome / `headless-shell`. Это важно учитывать при локальной сборке и при переносе в новые окружения.

В корневом `docker-compose.yml` локальный сервис также проброшен на `http://localhost:8082`, поэтому локально возможны два сценария:

- отдельный запуск напрямую с `ADDR=:7860`;
- запуск через compose с внешним портом `8082`.

## Интеграция с backend

Основной API обращается к этому сервису по `PRINT_SERVICE_URL`. Для локальной docker-сети дефолт в backend - `http://print-service:8082`.

Если меняется порт, имя сервиса или путь endpoint, надо синхронно обновлять:

- `print-service`;
- `backend`;
- документацию в обоих README.

## Что держать в актуальном состоянии

- если добавляются новые PDF-шаблоны - перечисляй их здесь;
- если меняются endpoint или query-параметры - обновляй раздел HTTP API;
- если меняются требования к Chrome/headless-shell - обновляй раздел Docker;
- если сервис продолжает деплоиться в Hugging Face, не удаляй YAML front matter в начале файла.
