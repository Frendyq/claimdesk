package participants

import (
	"context"
	"fmt"
	"claimdesk/internal/clients"
)

type Service struct {
	repo       *Repository
	clientsSvc *clients.Service
}

func NewService(repo *Repository, clientsSvc *clients.Service) *Service {
	return &Service{repo: repo, clientsSvc: clientsSvc}
}

func (s *Service) Upsert(ctx context.Context, caseID int64, req UpsertRequest) (*Participant, error) {
	fmt.Println("🕵️‍♂️ СЕРВИС УЧАСТНИКОВ: Начинаем работу!")

	// Собираем данные клиента в одну кучу
	clientData := clients.ListItem{
		FullName:        ptrToString(req.FullName),
		Phone:           ptrToString(req.ContactPhone),
		IIN:             ptrToString(req.IIN),
		Email:           ptrToString(req.Email),
		VehicleInfo:     ptrToString(req.VehicleInfo),
		VehicleLocation: ptrToString(req.VehicleLocation),
	}

	// СЦЕНАРИЙ 1: Клиента вообще нет (Новички)
	if req.ClientID == nil || *req.ClientID == 0 {
		fmt.Println("⚡ ClientID пустой! Создаем нового клиента с нуля...")

		clientID, err := s.clientsSvc.Create(ctx, clientData)
		if err != nil {
			return nil, fmt.Errorf("failed to create full client: %w", err)
		}

		req.ClientID = &clientID
		fmt.Printf("✅ Аккаунт создан, ClientID: %d\n", clientID)

		// СЦЕНАРИЙ 2: Клиент есть в базе (Старички или Призраки)
	} else {
		fmt.Printf("⚠️ ClientID уже есть (%d). Проверяем наличие Keycloak...\n", *req.ClientID)

		// Вызываем нашу новую умную проверку
		err := s.clientsSvc.EnsureKeycloakLink(ctx, *req.ClientID, clientData)
		if err != nil {
			fmt.Println("❌ Ошибка при привязке Keycloak:", err)
			return nil, fmt.Errorf("keycloak sync error: %w", err)
		} else {
			fmt.Println("✅ Keycloak аккаунт проверен/успешно привязан!")
		}
	}

	fmt.Println("💾 Сохраняем участника в базу...")
	return s.repo.Upsert(ctx, caseID, req)
}

func ptrToString(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func (s *Service) ListByCaseID(ctx context.Context, caseID int64) ([]*Participant, error) {
	return s.repo.ListByCaseID(ctx, caseID)
}
func (s *Service) Delete(ctx context.Context, caseID, pID int64) error {
	return s.repo.Delete(ctx, caseID, pID)
}
