package applications

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) Create(ctx context.Context, req CreateRequest) (*Application, error) {
	const q = `
		INSERT INTO applications (full_name, phone, description)
		VALUES ($1, $2, $3)
		RETURNING application_id, full_name, phone, description, status,
		          reviewed_by, case_id, created_at, updated_at
	`
	app := &Application{}
	err := r.db.QueryRow(ctx, q, req.FullName, req.Phone, req.Description).Scan(
		&app.ID, &app.FullName, &app.Phone, &app.Description, &app.Status,
		&app.ReviewedBy, &app.CaseID, &app.CreatedAt, &app.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("create application: %w", err)
	}
	return app, nil
}

func (r *Repository) GetByID(ctx context.Context, id int64) (*Application, error) {
	const q = `
		SELECT application_id, full_name, phone, description, status,
		       reviewed_by, case_id, created_at, updated_at
		FROM applications
		WHERE application_id = $1
	`
	app := &Application{}
	err := r.db.QueryRow(ctx, q, id).Scan(
		&app.ID, &app.FullName, &app.Phone, &app.Description, &app.Status,
		&app.ReviewedBy, &app.CaseID, &app.CreatedAt, &app.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("get application %d: %w", id, err)
	}
	return app, nil
}

func (r *Repository) List(ctx context.Context, f ListFilter) ([]*Application, int, error) {
	if f.Limit <= 0 {
		f.Limit = 20
	}
	if f.Page <= 0 {
		f.Page = 1
	}
	offset := (f.Page - 1) * f.Limit

	// Строим WHERE динамически
	where := "WHERE 1=1"
	args := []any{}
	n := 1

	if f.Status != "" {
		where += fmt.Sprintf(" AND status = $%d", n)
		args = append(args, string(f.Status))
		n++
	}
	if strings.TrimSpace(f.Search) != "" {
		where += fmt.Sprintf(" AND (COALESCE(full_name, '') ILIKE $%d OR COALESCE(phone, '') ILIKE $%d OR COALESCE(description, '') ILIKE $%d)", n, n, n)
		args = append(args, "%"+strings.TrimSpace(f.Search)+"%")
		n++
	}

	// Общее количество
	var total int
	err := r.db.QueryRow(ctx,
		"SELECT COUNT(*) FROM applications "+where, args...,
	).Scan(&total)
	if err != nil {
		return nil, 0, fmt.Errorf("count applications: %w", err)
	}

	// Данные
	args = append(args, f.Limit, offset)
	q := fmt.Sprintf(`
		SELECT application_id, full_name, phone, description, status,
		       reviewed_by, case_id, created_at, updated_at
		FROM applications
		%s
		ORDER BY created_at DESC
		LIMIT $%d OFFSET $%d
	`, where, n, n+1)

	rows, err := r.db.Query(ctx, q, args...)
	if err != nil {
		return nil, 0, fmt.Errorf("list applications: %w", err)
	}
	defer rows.Close()

	var apps []*Application
	for rows.Next() {
		app := &Application{}
		if err := rows.Scan(
			&app.ID, &app.FullName, &app.Phone, &app.Description, &app.Status,
			&app.ReviewedBy, &app.CaseID, &app.CreatedAt, &app.UpdatedAt,
		); err != nil {
			return nil, 0, err
		}
		apps = append(apps, app)
	}
	return apps, total, rows.Err()
}

func (r *Repository) UpdateStatus(ctx context.Context, id int64, status Status, reviewedBy int64) error {
	const q = `
		UPDATE applications
		SET status = $1, reviewed_by = $2, updated_at = now()
		WHERE application_id = $3
	`
	tag, err := r.db.Exec(ctx, q, string(status), reviewedBy, id)
	if err != nil {
		return fmt.Errorf("update application status: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("application %d not found", id)
	}
	return nil
}
