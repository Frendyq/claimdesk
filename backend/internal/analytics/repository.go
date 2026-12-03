package analytics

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

// Вспомогательная функция для выполнения запроса и возврата map[string]int
func (r *Repository) fetchMapInt(ctx context.Context, query string, args ...any) (map[string]int, error) {
	rows, err := r.db.Query(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	results := make(map[string]int)
	for rows.Next() {
		var key string
		var count int
		if err := rows.Scan(&key, &count); err == nil {
			results[key] = count
		}
	}
	return results, nil
}

func (r *Repository) GetCaseStats(ctx context.Context, lawyerID, insuranceID, stageID, start, end string) (map[string]int, error) {
	args := []any{}
	n := 1

	stageJoin := ""
	if stageID != "" {
		stageJoin = fmt.Sprintf(`
            JOIN (
                SELECT DISTINCT ON (case_id) case_id, stage_id
                FROM case_stage_update
                ORDER BY case_id, created_at DESC
            ) cur ON cur.case_id = c.case_id AND cur.stage_id = $%d`, n)
		args = append(args, stageID)
		n++
	}

	where := "WHERE 1=1"
	if lawyerID != "" {
		where += fmt.Sprintf(" AND c.lawyer_employee_id = $%d", n)
		args = append(args, lawyerID); n++
	}
	if insuranceID != "" {
		where += fmt.Sprintf(" AND c.insurance_company_id = $%d", n)
		args = append(args, insuranceID); n++
	}
	if start != "" && end != "" {
		where += fmt.Sprintf(" AND c.created_at::date BETWEEN $%d AND $%d", n, n+1)
		args = append(args, start, end); n += 2
	}

	query := fmt.Sprintf(`
        SELECT s.name, COUNT(c.case_id)
        FROM case_status s
        LEFT JOIN cases c ON s.case_status_id = c.case_status_id
        %s
        %s
        GROUP BY s.name`, stageJoin, where)

	return r.fetchMapInt(ctx, query, args...)
}

func (r *Repository) GetOverdueCount(ctx context.Context, lawyerID, start, end string) (int, error) {
	args := []any{}
	n := 1
	where := "WHERE c.created_at < (NOW() - INTERVAL '30 days') AND s.code != 'CLOSED'"

	if lawyerID != "" {
		where += fmt.Sprintf(" AND c.lawyer_employee_id = $%d", n)
		args = append(args, lawyerID); n++
	}
	if start != "" && end != "" {
		where += fmt.Sprintf(" AND c.created_at::date BETWEEN $%d AND $%d", n, n+1)
		args = append(args, start, end); n += 2
	}

	sql := fmt.Sprintf(`SELECT COUNT(*) FROM cases c JOIN case_status s ON c.case_status_id = s.case_status_id %s`, where)

	var count int
	err := r.db.QueryRow(ctx, sql, args...).Scan(&count)
	return count, err
}

func (r *Repository) GetLawyersWorkload(ctx context.Context, start, end string) (map[string]int, error) {
	dateFilter := ""
	args := []any{}
	if start != "" && end != "" {
		dateFilter = " AND c.created_at::date BETWEEN $1 AND $2"
		args = append(args, start, end)
	}

	query := fmt.Sprintf(`
        SELECT e.full_name, COUNT(c.case_id) as active_cases
        FROM employee e
        JOIN cases c ON e.employee_id = c.lawyer_employee_id
        WHERE c.case_status_id != (SELECT case_status_id FROM case_status WHERE code = 'CLOSED' LIMIT 1)
        %s
        GROUP BY e.full_name
        ORDER BY active_cases DESC;`, dateFilter)

	return r.fetchMapInt(ctx, query, args...)
}

func (r *Repository) GetConversion(ctx context.Context, start, end string) (int, int, float64, error) {
	dateFilter := ""
	args := []any{}
	if start != "" && end != "" {
		dateFilter = " WHERE created_at::date BETWEEN $1 AND $2"
		args = append(args, start, end)
	}

	query := fmt.Sprintf(`
        SELECT 
            (SELECT COUNT(*) FROM applications %s) as total_apps,
            (SELECT COUNT(*) FROM cases %s) as total_cases,
            COALESCE(ROUND((SELECT COUNT(*)::numeric FROM cases %s) / NULLIF((SELECT COUNT(*)::numeric FROM applications %s), 0) * 100, 2), 0) as rate;`,
		dateFilter, dateFilter, dateFilter, dateFilter)

	var apps, casesCount int
	var rate float64
	err := r.db.QueryRow(ctx, query, args...).Scan(&apps, &casesCount, &rate)
	return apps, casesCount, rate, err
}

func (r *Repository) GetStageDuration(ctx context.Context, start, end string) (map[string]float64, error) {
	dateFilter := ""
	args := []any{}
	if start != "" && end != "" {
		dateFilter = " WHERE created_at::date BETWEEN $1 AND $2"
		args = append(args, start, end)
	}

	query := fmt.Sprintf(`
        WITH durations AS (
            SELECT stage_id, created_at, LEAD(created_at) OVER (PARTITION BY case_id ORDER BY created_at) as next_at
            FROM case_stage_update %s
        )
        SELECT s.name, COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (next_at - created_at)) / 86400)::numeric, 1), 0) as avg_days
        FROM durations d JOIN stage s ON d.stage_id = s.stage_id
        WHERE next_at IS NOT NULL GROUP BY s.name, s.sort_order ORDER BY s.sort_order ASC;`, dateFilter)

	rows, err := r.db.Query(ctx, query, args...)
	if err != nil { return nil, err }
	defer rows.Close()

	results := make(map[string]float64)
	for rows.Next() {
		var key string
		var val float64
		if err := rows.Scan(&key, &val); err == nil { results[key] = val }
	}
	return results, nil
}

func (r *Repository) GetMinDate(ctx context.Context) (time.Time, error) {
	var minDate time.Time
	err := r.db.QueryRow(ctx, "SELECT COALESCE(MIN(created_at), NOW()) FROM cases").Scan(&minDate)
	return minDate, err
}

type SimpleItem struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
}

func (r *Repository) GetInsuranceStats(ctx context.Context) (map[string]int, error) {
	query := `SELECT i.name, COUNT(c.case_id) FROM insurance_company i JOIN cases c ON i.insurance_company_id = c.insurance_company_id GROUP BY i.name;`
	return r.fetchMapInt(ctx, query)
}

func (r *Repository) GetFinanceStats(ctx context.Context) (map[string]int, error) {
	query := `SELECT TO_CHAR(created_at, 'YYYY-MM') as month, COUNT(*) FROM cases GROUP BY month ORDER BY month DESC;`
	return r.fetchMapInt(ctx, query)
}

func (r *Repository) GetInsuranceList(ctx context.Context) ([]SimpleItem, error) {
	query := `SELECT insurance_company_id, name FROM insurance_company ORDER BY name ASC;`
	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []SimpleItem
	for rows.Next() {
		var i SimpleItem
		if err := rows.Scan(&i.ID, &i.Name); err == nil {
			results = append(results, i)
		}
	}
	return results, nil
}

func (r *Repository) GetEmployeesList(ctx context.Context) ([]SimpleItem, error) {
	query := `SELECT employee_id, full_name FROM employee ORDER BY full_name ASC;`
	rows, err := r.db.Query(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []SimpleItem
	for rows.Next() {
		var i SimpleItem
		if err := rows.Scan(&i.ID, &i.Name); err == nil {
			results = append(results, i)
		}
	}
	return results, nil
}