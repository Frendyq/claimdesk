# ── Сборка бинарника ──
FROM --platform=$BUILDPLATFORM golang:1.26-alpine AS builder

# Теперь мы работаем прямо в корне образа
WORKDIR /app
RUN apk add --no-cache ca-certificates

# Копируем конфиги (теперь они в корне репозитория на HF)
COPY go.mod go.sum ./
RUN go mod download

# Копируем всё остальное содержимое (тоже из корня)
COPY . .

# Собираем (путь ./cmd/main должен остаться, если cmd лежала внутри print-service)
RUN CGO_ENABLED=0 GOOS=linux go build -o /bin/print-service ./cmd/main

# ── Финальный образ ──
FROM chromedp/headless-shell:stable

USER root
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 user
WORKDIR /app

# Забираем бинарник из билдера
COPY --from=builder /bin/print-service .

RUN chown -R user:user /app
USER user

ENV PORT=7860
EXPOSE 7860

ENTRYPOINT ["./print-service"]