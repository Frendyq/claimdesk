package audit

import (
    "context"
    "github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
    db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
    return &Repository{db: db}
}

func (r *Repository) Insert(ctx context.Context, entry LogEntry) error {
    const q = `
        INSERT INTO case_logs (case_id, employee_id, action, details, created_at)
        VALUES ($1, $2, $3, $4, NOW())`
    _, err := r.db.Exec(ctx, q, entry.CaseID, entry.EmployeeID, entry.Action, entry.Details)
    return err
}

func (r *Repository) FetchByCase(ctx context.Context, caseID int64) ([]LogEntry, error) {
    const q = `
        SELECT l.log_id, l.action, l.details, l.created_at, e.full_name
        FROM case_logs l
        LEFT JOIN employee e ON l.employee_id = e.employee_id
        WHERE l.case_id = $1
        ORDER BY l.created_at DESC`
    
    rows, _ := r.db.Query(ctx, q, caseID)
    defer rows.Close()

    var logs []LogEntry
    for rows.Next() {
        var l LogEntry
        rows.Scan(&l.ID, &l.Action, &l.Details, &l.CreatedAt, &l.EmployeeName)
        logs = append(logs, l)
    }
    return logs, nil
}