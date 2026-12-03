package applications

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"claimdesk/internal/clients"
)

type Service struct {
	repo *Repository
	db   *pgxpool.Pool
	clientsSvc *clients.Service
}

func NewService(repo *Repository, db *pgxpool.Pool, clientsSvc *clients.Service) *Service {
	return &Service{repo: repo, db: db, clientsSvc: clientsSvc}
}

func (s *Service) Create(ctx context.Context, req CreateRequest) (*Application, error) {
	if strings.TrimSpace(req.FullName) == "" {
		return nil, errors.New("full_name is required")
	}
	if strings.TrimSpace(req.Phone) == "" {
		return nil, errors.New("phone is required")
	}
	return s.repo.Create(ctx, req)
}

func (s *Service) GetByID(ctx context.Context, id int64) (*Application, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *Service) List(ctx context.Context, f ListFilter) ([]*Application, int, error) {
	return s.repo.List(ctx, f)
}

func (s *Service) UpdateStatus(ctx context.Context, id int64, status Status, reviewedBy int64) error {
	validStatuses := map[Status]bool{
		StatusNew:       true,
		StatusReviewing: true,
		StatusAccepted:  true,
		StatusRejected:  true,
	}
	if !validStatuses[status] {
		return errors.New("invalid status")
	}
	return s.repo.UpdateStatus(ctx, id, status, reviewedBy)
}

// ConvertResult — результат конвертации заявки в дело
type ConvertResult struct {
	CaseID        int64 `json:"case_id"`
	ApplicationID int64 `json:"application_id"`
}

// Convert — конвертирует заявку в дело в одной транзакции
func (s *Service) Convert(ctx context.Context, applicationID int64, keycloakSub string) (*ConvertResult, error) {
	app, err := s.repo.GetByID(ctx, applicationID)
	if err != nil {
		return nil, fmt.Errorf("application not found: %w", err)
	}
	if app.Status == StatusRejected {
		return nil, errors.New("cannot convert rejected application")
	}
	if app.CaseID != nil {
		return nil, fmt.Errorf("application already converted to case_id=%d", *app.CaseID)
	}

	// Находим employee_id по keycloak sub
	var employeeID int64
	err = s.db.QueryRow(ctx,
		`SELECT employee_id FROM employee WHERE keycloak_user_id = $1`, keycloakSub,
	).Scan(&employeeID)
	if err != nil {
		return nil, fmt.Errorf("employee not found for sub %q: %w", keycloakSub, err)
	}

	tx, err := s.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer tx.Rollback(ctx)

	// Upsert клиента по телефону
	var clientID int64
	err = tx.QueryRow(ctx, `
		INSERT INTO client (full_name, phone, created_at)
		VALUES ($1, $2, now())
		ON CONFLICT (phone) DO UPDATE SET full_name = EXCLUDED.full_name
		RETURNING client_id
	`, app.FullName, app.Phone).Scan(&clientID)
	if err != nil {
		return nil, fmt.Errorf("upsert client: %w", err)
	}

	// Создаём дело
	var caseID int64
	err = tx.QueryRow(ctx, `
    INSERT INTO cases (client_id, case_status_id, description, lawyer_employee_id, created_at, updated_at)
    VALUES ($1, 1, $2, $3, now(), now())
    RETURNING case_id
	`, clientID, app.Description, employeeID).Scan(&caseID) 
	if err != nil {
		return nil, fmt.Errorf("create case: %w", err)
	}

	// Обновляем заявку
	_, err = tx.Exec(ctx, `
		UPDATE applications
		SET status = 'accepted', case_id = $1, reviewed_by = $2, updated_at = now()
		WHERE application_id = $3
	`, caseID, employeeID, applicationID)
	if err != nil {
		return nil, fmt.Errorf("update application: %w", err)
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO file_links (file_id, entity_type, entity_id, doc_type)
		SELECT fl.file_id, 'case', $1, fl.doc_type
		FROM file_links fl
		WHERE fl.entity_type = 'application' AND fl.entity_id = $2
		  AND NOT EXISTS (
			SELECT 1
			FROM file_links existing
			WHERE existing.file_id = fl.file_id
			  AND existing.entity_type = 'case'
			  AND existing.entity_id = $1
		  )
	`, caseID, applicationID)
	if err != nil {
		return nil, fmt.Errorf("link application files to case: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit: %w", err)
	}

	return &ConvertResult{
		CaseID:        caseID,
		ApplicationID: applicationID,
	}, nil
}
