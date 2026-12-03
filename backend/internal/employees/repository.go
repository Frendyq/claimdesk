package employees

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

func (r *Repository) Create(ctx context.Context, kID, fullName, username, role string, officeID *int) (int64, error) {
	var id int64

	query := `
		INSERT INTO employee (keycloak_user_id, full_name, email, role, office_id, created_at, last_login_at)
		VALUES ($1, $2, NULLIF($3, ''), $4, $5, now(), now())
		RETURNING employee_id
	`
	err := r.db.QueryRow(ctx, query, kID, fullName, username, role, officeID).Scan(&id)
	return id, err
}

// Убрал звездочку у OfficeID! Теперь это обычный int
type StaffItem struct {
	EmployeeID int64  `json:"employee_id"`
	FullName   string `json:"full_name"`
	Email      string `json:"email"`
	Role       string `json:"role"`
	OfficeID   int    `json:"office_id"`
}

func (r *Repository) List(ctx context.Context) ([]StaffItem, error) {
	// Добавил COALESCE(office_id, 0), чтобы база никогда не отдавала NULL
	rows, err := r.db.Query(ctx, `
		SELECT employee_id, full_name, COALESCE(email, ''), role, COALESCE(office_id, 0)
		FROM employee
		WHERE NOT is_deleted
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []StaffItem
	for rows.Next() {
		var item StaffItem
		if err := rows.Scan(&item.EmployeeID, &item.FullName, &item.Email, &item.Role, &item.OfficeID); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, nil
}

// Получаем ID Кейклоака по нашему ID в базе
func (r *Repository) GetKeycloakID(ctx context.Context, empID int64) (string, error) {
	var kID string
	err := r.db.QueryRow(ctx, "SELECT keycloak_user_id FROM employee WHERE employee_id = $1", empID).Scan(&kID)
	return kID, err
}

// Обновляем данные в базе
func (r *Repository) Update(ctx context.Context, empID int64, fullName, email, role string, officeID *int) error {
	_, err := r.db.Exec(ctx, `
		UPDATE employee 
		SET full_name = $1, email = $2, role = $3, office_id = $4 
		WHERE employee_id = $5
	`, fullName, email, role, officeID, empID)
	return err
}

// Софт-удаление (возвращает kID, чтобы мы могли грохнуть его в Keycloak)
func (r *Repository) Delete(ctx context.Context, empID int64) (string, error) {
	var kID string
	err := r.db.QueryRow(ctx, `
		UPDATE employee SET is_deleted = true WHERE employee_id = $1 RETURNING keycloak_user_id
	`, empID).Scan(&kID)
	return kID, err
}
