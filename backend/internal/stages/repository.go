package stages

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

// ListStages — справочник всех 21 этапа
func (r *Repository) ListStages(ctx context.Context) ([]*Stage, error) {
	rows, err := r.db.Query(ctx,
		`SELECT stage_id, sort_order, name, code FROM stage ORDER BY sort_order`,
	)
	if err != nil {
		return nil, fmt.Errorf("list stages: %w", err)
	}
	defer rows.Close()

	var result []*Stage
	for rows.Next() {
		s := &Stage{}
		if err := rows.Scan(&s.ID, &s.SortOrder, &s.Name, &s.Code); err != nil {
			return nil, err
		}
		result = append(result, s)
	}
	return result, rows.Err()
}

// AddUpdate — записать прохождение этапа по делу
func (r *Repository) AddUpdate(ctx context.Context, caseID int64, req AddStageRequest, createdBy *int64) (*StageUpdate, error) {
	const q = `
		INSERT INTO case_stage_update (case_id, stage_id, event_date, note, created_by, created_at)
		VALUES ($1, $2, $3, $4, $5, now())
		RETURNING update_id, case_id, stage_id, event_date, note, created_by, created_at
	`
	u := &StageUpdate{}
	err := r.db.QueryRow(ctx, q, caseID, req.StageID, req.EventDate, req.Note, createdBy).Scan(
		&u.ID, &u.CaseID, &u.StageID, &u.EventDate, &u.Note, &u.CreatedBy, &u.CreatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("add stage update: %w", err)
	}
	return u, nil
}

func (r *Repository) UpdateUpdate(ctx context.Context, updateID int64, stageID int64, dateStr string, note string) error {
	var eventDate *time.Time
	if dateStr != "" {
		// datetime-local с фронта обычно шлет формат "2006-01-02T15:04"
		// Если летит полный ISO, то RFC3339 ок.
		t, err := time.Parse("2006-01-02T15:04", dateStr)
		if err == nil {
			eventDate = &t
		} else {
			// Если не распарсилось, пробуем стандартный ISO
			t, err = time.Parse(time.RFC3339, dateStr)
			if err == nil {
				eventDate = &t
			}
		}
	}

	const q = `
        UPDATE case_stage_update 
        SET stage_id = $1, event_date = $2, note = $3, created_at = now()
        WHERE update_id = $4
    `
	// Используем Exec, так как нам не нужно ничего возвращать (RETURNING)
	tag, err := r.db.Exec(ctx, q, stageID, eventDate, note, updateID)
	if err != nil {
		return err
	}

	// Проверка: а была ли вообще такая запись?
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("запись с id %d не найдена", updateID)
	}

	return nil
}

// ListByCaseID — история этапов по делу (с названием этапа)
func (r *Repository) ListByCaseID(ctx context.Context, caseID int64) ([]*StageUpdate, error) {
	const q = `
		SELECT
			u.update_id, u.case_id, u.stage_id,
			s.name AS stage_name,
			u.event_date, u.note, u.created_by, u.created_at
		FROM case_stage_update u
		JOIN stage s ON s.stage_id = u.stage_id
		WHERE u.case_id = $1
		ORDER BY u.created_at ASC
	`
	rows, err := r.db.Query(ctx, q, caseID)
	if err != nil {
		return nil, fmt.Errorf("list stage updates: %w", err)
	}
	defer rows.Close()

	var result []*StageUpdate
	for rows.Next() {
		u := &StageUpdate{}
		if err := rows.Scan(
			&u.ID, &u.CaseID, &u.StageID,
			&u.StageName,
			&u.EventDate, &u.Note, &u.CreatedBy, &u.CreatedAt,
		); err != nil {
			return nil, err
		}
		result = append(result, u)
	}
	return result, rows.Err()
}
