package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	Addr                string
	DBDSN               string
	KeycloakURL         string
	KeycloakInternalURL string
	Realm               string
	ClientID            string
	KeycloakAdminSecret string

	S3Endpoint  string
	S3Region    string
	S3Bucket    string
	S3AccessKey string
	S3SecretKey string

	PrintServiceURL string // URL микросервиса генерации PDF
}

func MustLoad() Config {
	if err := godotenv.Load("../.env"); err != nil {
		if err := godotenv.Load(".env"); err != nil {
			log.Println("INFO: .env файл не найден, использую системные переменные")
		}
	}

	kURL := mustEnv("KEYCLOAK_URL")
	return Config{
		Addr:                getEnv("ADDR", ":8081"),
		DBDSN:               mustEnv("DB_DSN"),
		KeycloakURL:         kURL,
		KeycloakInternalURL: getEnv("KEYCLOAK_INTERNAL_URL", kURL),
		Realm:               mustEnv("KEYCLOAK_REALM"),
		ClientID:            mustEnv("KEYCLOAK_CLIENT_ID"),
		KeycloakAdminSecret: mustEnv("KEYCLOAK_ADMIN_SECRET"),

		S3Endpoint:  getEnv("S3_ENDPOINT", "storage.yandexcloud.net"),
		S3Region:    getEnv("S3_REGION", "ru-central1"),
		S3Bucket:    mustEnv("S3_BUCKET"),
		S3AccessKey: mustEnv("S3_ACCESS_KEY"),
		S3SecretKey: mustEnv("S3_SECRET_KEY"),

		PrintServiceURL: getEnv("PRINT_SERVICE_URL", "http://print-service:8082"),
	}
}

func getEnv(k, def string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return def
}

func mustEnv(k string) string {
	v := os.Getenv(k)
	if v == "" {
		panic("missing env: " + k)
	}
	return v
}
