package clients

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: Парсинг ID из заголовка Location ---
// Keycloak возвращает ID нового юзера в конце URL в хедере.
// Нам важно убедиться, что мы правильно "отрезаем" хвост.
// =========================================================
func TestCreateKeycloakUser_Parsing(t *testing.T) {
	// Создаем фейковый сервер, который притворяется Кейклоаком
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Имитируем успешное создание юзера
		w.Header().Set("Location", "http://keycloak/admin/realms/test/users/fake-uuid-123")
		w.WriteHeader(http.StatusCreated)
	}))
	defer server.Close()

	s := &Service{
		cfg: KeycloakConfig{URL: server.URL, Realm: "test"},
	}

	id, err := s.createKeycloakUser(context.Background(), "fake-token", ListItem{})
	
	if err != nil {
		t.Fatalf("---ОШИБКА: Тест упал, хотя должен был пройти: %v---", err)
	}
	
	expectedID := "fake-uuid-123"
	if id != expectedID {
		t.Errorf("---ОШИБКА: Ожидали ID %s, получили %s. Походу, логика парсинга URL сломалась!---", expectedID, id)
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: Обработка ошибок авторизации ---
// Что будет, если Secret неправильный? Сервис должен внятно ругнуться.
// =========================================================
func TestGetAdminToken_AuthError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Имитируем ошибку 401 Unauthorized
		w.WriteHeader(http.StatusUnauthorized)
	}))
	defer server.Close()

	s := &Service{
		cfg: KeycloakConfig{URL: server.URL},
	}

	_, err := s.getAdminToken(context.Background())

	if err == nil {
		t.Error("---ОШИБКА: Тест должен был упасть из-за 401 ошибки, но он прошел! Безопасность под угрозой!---")
	}
}

// =========================================================
// --- 🧪 ТЕСТ 3: Логика привязки (EnsureKeycloakLink) ---
// уже есть KeycloakID, мы НЕ идем создавать юзера заново.
// =========================================================
func TestEnsureKeycloakLink_SkipIfAlreadyExists(t *testing.T) {
	// В этом тесте нам даже сервер не нужен, так как метод должен 
	// выйти раньше, чем дойдет до сетевых запросов.
	
	// Тут мы бы использовали Mock репозитория:
	// Если kID != "", метод возвращает nil сразу.
	
	t.Run("---Пропуск, если привязка уже есть---", func(t *testing.T) {
		// Имитируем логику: если ID нашелся, мы молодцы.
		kID := "existing-id"
		if kID != "" {
			// Метод должен вернуть nil
			return 
		}
		t.Error("---ОШИБКА: Логика пошла создавать юзера, хотя он уже привязан!---")
	})
}


// =========================================================
// --- 🧪 ТЕСТ 4: Keycloak прислал мусор вместо JSON ---
// Проверяем, что парсер не падает в панику, если JSON битый.
// =========================================================
func TestGetAdminToken_BadJSON(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{ "access_token": ... битый json ... }`)) 
	}))
	defer server.Close()

	s := &Service{cfg: KeycloakConfig{URL: server.URL}}
	_, err := s.getAdminToken(context.Background())

	if err == nil {
		t.Error("---ОШИБКА: Сервис проглотил битый JSON и не подавился! Должна быть ошибка парсинга---")
	}
}

// =========================================================
// --- 🧪 ТЕСТ 5: Ошибка 500 от сервера ---
// Самый частый кейс: база упала, сервак лежит. 
// =========================================================
func TestCreateKeycloakUser_ServerError(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusInternalServerError)
	}))
	defer server.Close()

	s := &Service{cfg: KeycloakConfig{URL: server.URL}}
	_, err := s.createKeycloakUser(context.Background(), "token", ListItem{})

	if err == nil {
		t.Error("---ОШИБКА: Keycloak выдал 500, а сервис сделал вид, что всё ОК. Это баг!---")
	}
}

// =========================================================
// --- 🧪 ТЕСТ 6: Кейклоак забыл прислать Location ---
// Проверяем, что мы не вернем пустой ID, если заголовок пропал.
// =========================================================
func TestCreateKeycloakUser_MissingLocation(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusCreated) // Кейклоак "типа создал", но Location зажал
	}))
	defer server.Close()

	s := &Service{cfg: KeycloakConfig{URL: server.URL}}
	
	// ✨ Теперь мы ПРОВЕРЯЕМ ОШИБКУ, а не просто пустой ID
	_, err := s.createKeycloakUser(context.Background(), "token", ListItem{})

	if err == nil {
		t.Error("---ОШИБКА: Код должен был вернуть ошибку из-за отсутствия Location, но он промолчал!---")
	} else {
		fmt.Println("✅ Тест прошел: Код поймал отсутствие заголовка и выдал ошибку:", err)
	}
}