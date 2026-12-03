package stages

import (
	"context"
	"errors"
	"fmt"
	"claimdesk/internal/audit"
)

type Service struct {
	repo  *Repository
	audit *audit.Service
}

func NewService(repo *Repository, audit *audit.Service) *Service {
	return &Service{
		repo:  repo,
		audit: audit,
	}
}

func (s *Service) ListStages(ctx context.Context) ([]*Stage, error) {
	return s.repo.ListStages(ctx)
}

func (s *Service) AddUpdate(ctx context.Context, caseID int64, req AddStageRequest, actorID int64) (*StageUpdate, error) {
	// 1. Фикс баги с Foreign Key 🛡️
	var createdBy *int64
	if actorID > 0 {
		createdBy = &actorID
	}

	// 2. Сохраняем в базу
	u, err := s.repo.AddUpdate(ctx, caseID, req, createdBy)
	if err != nil {
		return nil, err
	}

	// 3. Логируем
	if actorID != 0 {
		var stageName string
		// Берем название этапа из справочника
		_ = s.repo.db.QueryRow(ctx, "SELECT name FROM stage WHERE stage_id = $1", req.StageID).Scan(&stageName)

		s.audit.Log(ctx, caseID, actorID, audit.ActionStageAdd, nil, map[string]any{
			"info": stageName,
			"new":  "Этап добавлен",
			"note": getStr(req.Note), // Чтобы не было пустых строк
		})
	}

	return u, nil
}

func (s *Service) ListByCaseID(ctx context.Context, caseID int64) ([]*StageUpdate, error) {
	if caseID == 0 {
		return nil, errors.New("case_id is required")
	}
	return s.repo.ListByCaseID(ctx, caseID)
}
func (s *Service) UpdateUpdate(ctx context.Context, updateID int64, stageID int64, dateStr string, note string, actorID int64) error {
	// 1. Сначала узнаем, что там БЫЛО (для лога)
	var oldStageName, oldNote string
	var caseID int64
	_ = s.repo.db.QueryRow(ctx, `
		SELECT s.name, su.note, su.case_id 
		FROM case_stage_update su 
		JOIN stage s ON su.stage_id = s.stage_id 
		WHERE su.update_id = $1`, updateID).Scan(&oldStageName, &oldNote, &caseID)

	// 2. Обновляем
	err := s.repo.UpdateUpdate(ctx, updateID, stageID, dateStr, note)
	if err != nil {
		return err
	}

	// 3. Логируем изменение
	if actorID != 0 {
		var newStageName string
		_ = s.repo.db.QueryRow(ctx, "SELECT name FROM stage WHERE stage_id = $1", stageID).Scan(&newStageName)

		info := "Обновлен этап"
		if oldStageName != newStageName {
			info = fmt.Sprintf("Этап изменен: %s -> %s", oldStageName, newStageName)
		}

		s.audit.Log(ctx, caseID, actorID, audit.ActionStageUpdate, oldStageName, map[string]any{
			"info": info,
			"new":  newStageName,
			"note": note,
		})
	}

	return nil
}

// Хелпер
func getStr(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}
