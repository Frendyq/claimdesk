package main

import (
	"context"
	"log"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/prometheus/client_golang/prometheus/promhttp"

	"print-service/internal/metrics"
	"print-service/internal/print"
)

func main() {
	_ = godotenv.Load()

	originsRaw := getenv("ALLOWED_ORIGINS", "http://localhost:5173")
	allowedOrigins := strings.Split(originsRaw, ",")
	addr := getenv("ADDR", ":7860")
	dbDSN := mustenv("DB_DSN")

	ctx := context.Background()

	// 1. Подключение к БД
	pool, err := pgxpool.New(ctx, dbDSN)
	if err != nil {
		log.Fatal("🔴 db connect:", err)
	}
	defer pool.Close()

	if err := pool.Ping(ctx); err != nil {
		log.Fatal("🔴 db ping:", err)
	}
	slog.Info("🟢 connected to database")

	// 2. Инициализация сервиса
	svc, err := print.NewService(pool)
	if err != nil {
		log.Fatal("🔴 print service init:", err)
	}
	h := print.NewHandler(svc)

	// 3. Роутинг
	r := chi.NewRouter()

	// ВАЖНО: Порядок мидлварей
	r.Use(metrics.PrometheusMiddleware)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins: allowedOrigins,
		AllowedMethods: []string{"GET", "OPTIONS"},
		AllowedHeaders: []string{"Accept", "Authorization", "Content-Type"},
		MaxAge:         300,
	}))

	// Системные ручки
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("🟢 ok"))
	})

	// Ручка для Прометея
	r.Group(func(r chi.Router) {

		r.Use(middleware.BasicAuth("print-metrics", map[string]string{
			"admin": "passpass",
		}))

		r.Handle("/metrics", promhttp.Handler())
	})

	// Бизнес-логика печати
	r.Get("/print/insurance", h.PrintInsuranceClaim)
	r.Get("/print/damage", h.PrintDamageClaim)

	// 4. Запуск сервера
	srv := &http.Server{
		Addr:              addr,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
		WriteTimeout:      60 * time.Second,
	}

	slog.Info("🟢 print-service started with metrics", "addr", addr)
	log.Fatal(srv.ListenAndServe())
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

func mustenv(key string) string {
	v := os.Getenv(key)
	if v == "" {
		log.Fatalf("🔴 env %s is required", key)
	}
	return v
}
