package main

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"time"

	"claimdesk/internal/auth"
	"claimdesk/internal/config"
	"claimdesk/internal/db"
	"claimdesk/internal/httpapi"

	"github.com/joho/godotenv"
)

// @title           ClaimDesk API
// @version         1.0
// @description     Backend API for ClaimDesk
// @BasePath        /
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
func main() {
	err := godotenv.Load()
	if err != nil {
		slog.Warn("🔴 Файл .env не найден, использую системные переменные")
	}

	// Настройка логгера
	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))
	slog.SetDefault(logger)

	cfg := config.MustLoad()

	slog.Info("🟡 Подключение к базе данных...", "host", "neon.tech")
	ctx := context.Background()
	pool, err := db.NewPool(ctx, cfg.DBDSN)
	if err != nil {
		slog.Error("🔴 Ошибка подключения к БД", "error", err)
		os.Exit(1)
	}
	defer pool.Close()
	slog.Info("🟢 Соединение с БД установлено")

	slog.Info("🟡 Проверка миграций...")
	if err := db.RunMigrations(ctx, pool, "migrations"); err != nil {
		slog.Error("🔴 Ошибка миграций", "error", err)
		os.Exit(1)
	}
	slog.Info("🟢 Миграции проверены/применены")

	slog.Info("🟡 Инициализация Keycloak...", "url", cfg.KeycloakURL, "realm", cfg.Realm)
	jwks := auth.NewJWKSCache(cfg.KeycloakInternalURL, cfg.Realm)
	am := auth.NewAuthMiddleware(cfg.KeycloakURL, cfg.Realm, cfg.ClientID, jwks, pool)

	// ВАЖНО: Весь CORS и Прометей теперь живут внутри Routes!
	handler := httpapi.Routes(am, pool, cfg)

	// Настройка самого сервера
	srv := &http.Server{
		Addr:              cfg.Addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
	}

	slog.Info("🟢 Сервер запущен успешно",
		"addr", cfg.Addr,
		"version", "1.0",
		"time", time.Now().Format(time.RFC3339),
	)

	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		slog.Error("🔴 Критическая ошибка сервера", "error", err)
		os.Exit(1)
	}
}
