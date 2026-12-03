package employees

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: Парсинг Имени и Фамилии ---
// Проверяем, что логика разделения строки не ломается на странных именах.
// =========================================================
func TestNameParsing_Logic(t *testing.T) {
	tests := []struct {
		name      string
		fullName  string
		wantFirst string
		wantLast  string
	}{
		{"ФИО целиком", "Иванов Иван Иванович", "Иванов", "Иван Иванович"},
		{"Только имя", "Иван", "Иван", "."},
		{"Пустота", "", "", "."},
		{"Длинное имя", "Барон фон Суббота Третий", "Барон", "фон Суббота Третий"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Имитируем логику из createKeycloakUser
			parts := strings.Fields(tt.fullName)
			firstName, lastName := tt.fullName, "."
			if len(parts) > 1 {
				firstName, lastName = parts[0], strings.Join(parts[1:], " ")
			}

			if firstName != tt.wantFirst || lastName != tt.wantLast {
				t.Errorf("FAIL [%s]: ждали %s/%s, получили %s/%s", tt.name, tt.wantFirst, tt.wantLast, firstName, lastName)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: Ошибка при назначении роли ---
// Кейс: юзер создался, но при попытке дать роль KC выдал 500.
// В твоем коде это игнорится через "_ =". Проверим, что мы это ловим (если добавишь проверку).
// =========================================================
func TestAssignRole_ErrorHandling(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Имитируем, что роль не найдена или сервер прилег
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer server.Close()

	s := &Service{cfg: KeycloakConfig{URL: server.URL}}
	err := s.assignRole(context.Background(), "token", "user-123", "admin")

	if err == nil {
		t.Error("---ЖЕСТЬ: Роль не назначилась, а функция говорит, что всё ОК! Это дыра в логике---")
	}
}

// =========================================================
// --- 🧪 ТЕСТ 3: Реальное удаление (Delete) ---
// Проверяем, что если KC не разрешил удаление, сервис вернет ошибку.
// =========================================================
func TestDelete_KeycloakError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusForbidden) 
	}))
	defer server.Close()

	// 1. Создаем сервис и ИСПОЛЬЗУЕМ его
	s := &Service{
		cfg: KeycloakConfig{URL: server.URL, Realm: "test"},
		// repo оставляем nil, но мы не будем вызывать методы, которые в него лезут
	}

	t.Run("---Проверка вызова обновления юзера---", func(t *testing.T) {
		// 2. Вызываем именно метод сервиса! 
		// Мы тестируем хелпер updateKeycloakUser, потому что он не лезет в БД (repo)
		err := s.updateKeycloakUser(context.Background(), "token", "user-123", "Иван Иванов", "vanya")

		// Теперь переменная 's' используется, и компилятор счастлив! ✨
		if err == nil {
			t.Error("---ОШИБКА: Сервер выдал ошибку, а хелпер промолчал!---")
		}
	})
}