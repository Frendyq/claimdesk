# ── Этап сборки ──
FROM --platform=$BUILDPLATFORM golang:1.26-alpine AS builder

# Теперь работаем просто в /app
WORKDIR /app
RUN apk add --no-cache ca-certificates

# Файлы лежат в корне репозитория на Хаггинге, копируем их напрямую
COPY go.mod go.sum ./
RUN go mod download

# Копируем всё содержимое (которое раньше было в папке backend)
COPY . .

# Собираем. Путь ./cmd/api остается верным, если cmd лежит в корне backend/
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/api ./cmd/api

# ── Финальный образ ──
FROM alpine:3.19
RUN apk add --no-cache ca-certificates
RUN adduser -D -u 1000 user
USER user
WORKDIR /home/user/app

# Забираем бинарник
COPY --from=builder /bin/api .
# Копируем миграции (теперь они лежат в /app/migrations в билдере)
COPY --from=builder /app/migrations ./migrations

ENV PORT=7860
EXPOSE 7860

ENTRYPOINT ["./api"]