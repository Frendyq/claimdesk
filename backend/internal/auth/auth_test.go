package auth

import (
	"net/http/httptest"
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: bearerToken ---
// Проверяем, умеем ли мы выгрызать токен из заголовка.
// =========================================================
func TestBearerToken(t *testing.T) {
	tests := []struct {
		name    string
		header  string
		wantErr bool
		want    string
	}{
		{"Чистый Bearer", "Bearer super-secret-token", false, "super-secret-token"},
		{"Нижний регистр bearer", "bearer token123", false, "token123"},
		{"Нет заголовка", "", true, ""},
		{"Кривой формат", "Token only-token", true, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest("GET", "/", nil)
			if tt.header != "" {
				req.Header.Set("Authorization", tt.header)
			}
			got, err := bearerToken(req)
			if (err != nil) != tt.wantErr {
				t.Errorf("FAIL [%s]: wantErr %v, got %v", tt.name, tt.wantErr, err)
			}
			if got != tt.want {
				t.Errorf("FAIL [%s]: want %s, got %s", tt.name, tt.want, got)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: audContains ---
// Проверяем, не пускаем ли мы токены от чужих приложений.
// =========================================================
func TestAudContains(t *testing.T) {
	clientID := "my-backend"
	
	t.Run("Одна строка (валидно)", func(t *testing.T) {
		if !audContains("my-backend", clientID) { t.Error("Должно было найти") }
	})

	t.Run("Массив строк (валидно)", func(t *testing.T) {
		auds := []any{"other-app", "my-backend"}
		if !audContains(auds, clientID) { t.Error("Должно было найти в массиве") }
	})

	t.Run("Чужой клиент", func(t *testing.T) {
		if audContains("hacker-app", clientID) { t.Error("Не должно было пустить!") }
	})
}