package employees

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

type KeycloakConfig struct {
	URL    string
	Realm  string
	Client string
	Secret string
}

type Service struct {
	repo *Repository
	cfg  KeycloakConfig
}

func NewService(repo *Repository, cfg KeycloakConfig) *Service {
	return &Service{repo: repo, cfg: cfg}
}

func (s *Service) Create(ctx context.Context, fullName, username, password, role string, officeID *int) (int64, error) {
	token, err := s.getAdminToken(ctx)
	if err != nil { return 0, err }

	kID, err := s.createKeycloakUser(ctx, token, fullName, username, password)
	if err != nil { return 0, err }

	if err := s.assignRole(ctx, token, kID, role); err != nil {
        return 0, fmt.Errorf("could not assign role: %w", err)
    }

	return s.repo.Create(ctx, kID, fullName, username, role, officeID)
}

func (s *Service) getAdminToken(ctx context.Context) (string, error) {
	data := url.Values{}
	data.Set("grant_type", "client_credentials")
	data.Set("client_id", s.cfg.Client)
	data.Set("client_secret", s.cfg.Secret)

	req, _ := http.NewRequestWithContext(ctx, "POST", s.cfg.URL+"/realms/"+s.cfg.Realm+"/protocol/openid-connect/token", strings.NewReader(data.Encode()))
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")

	resp, err := http.DefaultClient.Do(req)
	if err != nil || resp.StatusCode != 200 { return "", fmt.Errorf("auth error") }
	defer resp.Body.Close()

	var res struct { AccessToken string `json:"access_token"` }
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
        return "", fmt.Errorf("failed to decode token: %w", err)
    }
	return res.AccessToken, nil
}

func (s *Service) createKeycloakUser(ctx context.Context, token, fullName, username, password string) (string, error) {
	parts := strings.Fields(fullName)
	firstName, lastName := fullName, "."
	if len(parts) > 1 {
		firstName, lastName = parts[0], strings.Join(parts[1:], " ")
	}

	userBody := map[string]any{
		"username":  username,
		"enabled":   true,
		"firstName": firstName,
		"lastName":  lastName,
		"credentials": []map[string]any{
			{"type": "password", "value": password, "temporary": false}, 
		},
	}

	body, _ := json.Marshal(userBody)
	req, _ := http.NewRequestWithContext(ctx, "POST", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/users", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	resp, err := http.DefaultClient.Do(req)
	if err != nil { return "", err }
	defer resp.Body.Close()

	if resp.StatusCode != 201 { return "", fmt.Errorf("kc create error: %d", resp.StatusCode) }

	loc := resp.Header.Get("Location")
    if loc == "" {
        return "", fmt.Errorf("keycloak didn't return location header")
    }
	locParts := strings.Split(loc, "/")
	return locParts[len(locParts)-1], nil
}

func (s *Service) assignRole(ctx context.Context, token, userID, roleName string) error {
    roleReq, _ := http.NewRequestWithContext(ctx, "GET", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/roles/"+roleName, nil)
    roleReq.Header.Set("Authorization", "Bearer "+token)
    
    roleResp, err := http.DefaultClient.Do(roleReq)
    if err != nil { return err }
    defer roleResp.Body.Close()

    if roleResp.StatusCode != 200 { return fmt.Errorf("role %s not found in keycloak", roleName) }

    var roleData map[string]any
    if err := json.NewDecoder(roleResp.Body).Decode(&roleData); err != nil {
        return fmt.Errorf("failed to decode role data: %w", err)
    }

    assignBody, _ := json.Marshal([]any{roleData})
    assignReq, _ := http.NewRequestWithContext(ctx, "POST", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/users/"+userID+"/role-mappings/realm", bytes.NewBuffer(assignBody))
    assignReq.Header.Set("Authorization", "Bearer "+token)
    assignReq.Header.Set("Content-Type", "application/json")

    assignResp, err := http.DefaultClient.Do(assignReq)
    if err != nil { return err }
    defer assignResp.Body.Close()

    if assignResp.StatusCode >= 400 {
        return fmt.Errorf("failed to assign role in keycloak: status %d", assignResp.StatusCode)
    }
    
    return nil
}

func (s *Service) List(ctx context.Context) ([]StaffItem, error) {
	return s.repo.List(ctx)
}

// ── НОВЫЕ МЕТОДЫ ДЛЯ СЕРВИСА ──────────────────────────────────────────

func (s *Service) Update(ctx context.Context, empID int64, fullName, username, password, role string, officeID *int) error {
	// 1. Узнаем, кто это в Кейклоаке
	kID, err := s.repo.GetKeycloakID(ctx, empID)
	if err != nil { return err }

	token, err := s.getAdminToken(ctx)
	if err != nil { return err }

	// 2. Обновляем профиль в Keycloak
	_ = s.updateKeycloakUser(ctx, token, kID, fullName, username)

	// 3. Если прислали новый пароль — меняем его
	if password != "" {
		_ = s.resetKeycloakPassword(ctx, token, kID, password)
	}

	// 4. Вешаем новую роль (в Кейклоаке она просто добавится к текущим)
	_ = s.assignRole(ctx, token, kID, role)

	// 5. Сохраняем в нашу БД
	return s.repo.Update(ctx, empID, fullName, username, role, officeID)
}

func (s *Service) Delete(ctx context.Context, empID int64) error {
	kID, err := s.repo.Delete(ctx, empID)
	if err != nil { return err }

	token, err := s.getAdminToken(ctx)
	if err != nil { return err }

	req, _ := http.NewRequestWithContext(ctx, "DELETE", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/users/"+kID, nil)
	req.Header.Set("Authorization", "Bearer "+token)
	
	resp, err := http.DefaultClient.Do(req)
	if err != nil { return err } 
	defer resp.Body.Close()

	//  Если Кейклоак не вернул 204 (No Content) или 200 — это ошибка!
	if resp.StatusCode >= 400 {
		return fmt.Errorf("keycloak delete failed: status %d", resp.StatusCode)
	}

	return nil
}

// ── ХЕЛПЕРЫ KEYCLOAK ──────────────

func (s *Service) updateKeycloakUser(ctx context.Context, token, kID, fullName, username string) error {
	parts := strings.Fields(fullName)
	firstName, lastName := fullName, "."
	if len(parts) > 1 {
		firstName, lastName = parts[0], strings.Join(parts[1:], " ")
	}

	body, _ := json.Marshal(map[string]any{
		"username":  username,
		"firstName": firstName,
		"lastName":  lastName,
	})

	req, _ := http.NewRequestWithContext(ctx, "PUT", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/users/"+kID, bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err == nil { defer resp.Body.Close() }

	if resp.StatusCode >= 400 {
		return fmt.Errorf("keycloak update user failed: status %d", resp.StatusCode)
	}
	return err
}

func (s *Service) resetKeycloakPassword(ctx context.Context, token, kID, password string) error {
	body, _ := json.Marshal(map[string]any{
		"type":      "password",
		"value":     password,
		"temporary": false,
	})

	req, _ := http.NewRequestWithContext(ctx, "PUT", s.cfg.URL+"/admin/realms/"+s.cfg.Realm+"/users/"+kID+"/reset-password", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err == nil { defer resp.Body.Close() }

	if resp.StatusCode >= 400 {
		return fmt.Errorf("keycloak update user failed: status %d", resp.StatusCode)
	}
	return err
}