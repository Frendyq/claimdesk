package clients

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

type Service struct {
	repo *Repository
	cfg  KeycloakConfig
}

type KeycloakConfig struct {
	URL    string
	Realm  string
	Client string
	Secret string
}

func NewService(repo *Repository, cfg KeycloakConfig) *Service {
	return &Service{repo: repo, cfg: cfg}
}

func (s *Service) Create(ctx context.Context, item ListItem) (int64, error) {
	fmt.Println("🚀 Начинаем создание клиента:", item.Email)

	token, err := s.getAdminToken(ctx)
	if err != nil {
		fmt.Println("❌ Ошибка получения токена:", err)
		return 0, err
	}
	fmt.Println("🔑 Токен получен успешно")

	kID, err := s.createKeycloakUser(ctx, token, item)
	if err != nil {
		fmt.Println("❌ Ошибка создания в Keycloak:", err)
		return 0, err
	}
	fmt.Println("✅ Keycloak вернул ID:", kID)

	return s.repo.Create(ctx, item, kID)
}

func (s *Service) getAdminToken(ctx context.Context) (string, error) {
	data := url.Values{}
	data.Set("grant_type", "client_credentials")
	data.Set("client_id", s.cfg.Client)
	data.Set("client_secret", s.cfg.Secret)

	u := s.cfg.URL + "/realms/" + s.cfg.Realm + "/protocol/openid-connect/token"
	fmt.Println("🔗 Запрос токена к:", u)

	req, _ := http.NewRequestWithContext(ctx, "POST", u, strings.NewReader(data.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return "", fmt.Errorf("auth error: status %d", resp.StatusCode)
	}

	var res struct {
		AccessToken string `json:"access_token"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
		fmt.Println("❌ Ошибка парсинга JSON от Keycloak:", err)
		return "", fmt.Errorf("failed to decode keycloak response: %w", err)
	}

	return res.AccessToken, nil
}

func (s *Service) createKeycloakUser(ctx context.Context, token string, item ListItem) (string, error) {
	userBody := map[string]any{
		"username":  item.Email,
		"email":     item.Email,
		"enabled":   true,
		"firstName": item.FullName,
		"credentials": []map[string]any{
			{"type": "password", "value": item.IIN, "temporary": false},
		},
	}

	body, _ := json.Marshal(userBody)
	u := s.cfg.URL + "/admin/realms/" + s.cfg.Realm + "/users"
	fmt.Println("📡 Создаем юзера по адресу:", u)

	req, _ := http.NewRequestWithContext(ctx, "POST", u, bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()

	fmt.Println("📥 Ответ Кейклоака:", resp.StatusCode)

	if resp.StatusCode != http.StatusCreated {
		return "", fmt.Errorf("keycloak error code: %d", resp.StatusCode)
	}

	loc := resp.Header.Get("Location")
	if loc == "" {
		return "", fmt.Errorf("keycloak created user but didn't provide location header")
	}

	parts := strings.Split(loc, "/")
	kID := parts[len(parts)-1]
	if kID == "" {
		return "", fmt.Errorf("could not parse keycloak id from location: %s", loc)
	}
	return kID, nil
}

// Проверяет, есть ли аккаунт в KC, и если нет — создает и привязывает
func (s *Service) EnsureKeycloakLink(ctx context.Context, clientID int64, item ListItem) error {
	// 1. Смотрим, есть ли уже привязка в БД
	kID, err := s.repo.GetKeycloakID(ctx, clientID)
	if err != nil {
		return fmt.Errorf("ошибка проверки БД: %w", err)
	}

	// Если kID не пустой, значит аккаунт уже есть, мы спокойны!
	if kID != "" {
		return nil
	}

	// 2. Аккаунта нет! Создаем в Keycloak
	token, err := s.getAdminToken(ctx)
	if err != nil {
		return fmt.Errorf("ошибка токена KC: %w", err)
	}

	newKID, err := s.createKeycloakUser(ctx, token, item)
	if err != nil {
		return fmt.Errorf("ошибка создания юзера KC: %w", err)
	}

	// 3. Сохраняем новый ID в нашу базу
	return s.repo.AttachKeycloak(ctx, clientID, newKID)
}

// Прокси методы
func (s *Service) List(ctx context.Context, q string, l int) ([]ListItem, error) {
	return s.repo.List(ctx, q, l)
}
func (s *Service) GetByID(ctx context.Context, id int64) (map[string]any, error) {
	return s.repo.GetByID(ctx, id)
}
func (s *Service) Update(ctx context.Context, id int64, n, p, i, e, v, l string) error {
	return s.repo.Update(ctx, id, n, p, i, e, v, l)
}
