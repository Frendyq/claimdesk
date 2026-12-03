package profile

import (
	"context"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ProfileType string

const (
	ProfileEmployee ProfileType = "employee"
	ProfileClient   ProfileType = "client"
)

type EnsureResult struct {
	Type ProfileType `json:"type"`
	ID   int64       `json:"id"`
}

type Claims struct {
	Sub        string
	Email      string
	Username   string
	FullName   string
	Roles      []string
	OfficeName string
}

func DetermineProfileType(roles []string) ProfileType {
	for _, role := range roles {
		switch strings.ToLower(strings.TrimSpace(role)) {
		case "chief", "admin", "lawyer", "consultant":
			return ProfileEmployee
		}
	}
	return ProfileClient
}

func Ensure(ctx context.Context, db *pgxpool.Pool, c Claims) (EnsureResult, error) {
	if db == nil {
		return EnsureResult{}, errors.New("db is nil")
	}

	c.Sub = strings.TrimSpace(c.Sub)
	c.Email = strings.TrimSpace(c.Email)
	c.Username = strings.TrimSpace(c.Username)
	c.FullName = strings.TrimSpace(c.FullName)
	c.OfficeName = strings.TrimSpace(c.OfficeName)

	if c.Sub == "" {
		return EnsureResult{}, errors.New("missing sub")
	}

	tx, err := db.Begin(ctx)
	if err != nil {
		return EnsureResult{}, err
	}
	defer tx.Rollback(ctx)

	profileType := DetermineProfileType(c.Roles)
	var id int64

	switch profileType {
	case ProfileEmployee:
		id, err = ensureEmployee(ctx, tx, c)
	default:
		id, err = ensureClient(ctx, tx, c)
	}
	if err != nil {
		return EnsureResult{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return EnsureResult{}, err
	}

	return EnsureResult{Type: profileType, ID: id}, nil
}

func ensureEmployee(ctx context.Context, tx pgx.Tx, c Claims) (int64, error) {
	fullName := displayName(c)
	role := pickEmployeeRole(c.Roles)
	officeID, err := resolveOfficeID(ctx, tx, c.OfficeName)
	if err != nil {
		return 0, err
	}

	if id, err := findLinkedEmployee(ctx, tx, c.Sub); err != nil {
		return 0, err
	} else if id != 0 {
		return id, updateEmployee(ctx, tx, id, c.Sub, fullName, role, officeID, c.Email)
	}

	if id, err := findAttachableEmployee(ctx, tx, c.Email); err != nil {
		return 0, err
	} else if id != 0 {
		return id, updateEmployee(ctx, tx, id, c.Sub, fullName, role, officeID, c.Email)
	}

	var id int64
	err = tx.QueryRow(ctx, `
		INSERT INTO employee (keycloak_user_id, full_name, role, office_id, email, created_at, last_login_at)
		VALUES ($1, $2, $3, $4, NULLIF($5, ''), now(), now())
		RETURNING employee_id
	`, c.Sub, fullName, role, officeID, c.Email).Scan(&id)
	return id, err
}

func ensureClient(ctx context.Context, tx pgx.Tx, c Claims) (int64, error) {
	fullName := displayName(c)

	if id, err := findLinkedClient(ctx, tx, c.Sub); err != nil {
		return 0, err
	} else if id != 0 {
		return id, updateClient(ctx, tx, id, c.Sub, fullName, c.Email)
	}

	if id, err := findAttachableClient(ctx, tx, c.Email); err != nil {
		return 0, err
	} else if id != 0 {
		return id, updateClient(ctx, tx, id, c.Sub, fullName, c.Email)
	}

	var id int64
	err := tx.QueryRow(ctx, `
		INSERT INTO client (keycloak_user_id, full_name, phone, email, created_at, last_login_at)
		VALUES ($1, $2, NULL, NULLIF($3, ''), now(), now())
		RETURNING client_id
	`, c.Sub, fullName, c.Email).Scan(&id)
	return id, err
}

func displayName(c Claims) string {
	if c.FullName != "" {
		return c.FullName
	}
	if c.Username != "" {
		return c.Username
	}
	return "Пользователь"
}

func resolveOfficeID(ctx context.Context, tx pgx.Tx, officeName string) (*int64, error) {
	officeName = strings.TrimSpace(officeName)
	if officeName == "" {
		return nil, nil
	}

	var officeID int64
	err := tx.QueryRow(ctx, `
		SELECT office_id
		FROM office
		WHERE NOT is_deleted AND name = $1
		ORDER BY office_id
		LIMIT 1
	`, officeName).Scan(&officeID)
	if err == nil {
		return &officeID, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return nil, err
	}

	err = tx.QueryRow(ctx, `
		INSERT INTO office (name, city)
		VALUES ($1, NULL)
		RETURNING office_id
	`, officeName).Scan(&officeID)
	if err != nil {
		return nil, err
	}

	return &officeID, nil
}

func findLinkedEmployee(ctx context.Context, tx pgx.Tx, sub string) (int64, error) {
	var id int64
	err := tx.QueryRow(ctx, `
		SELECT employee_id
		FROM employee
		WHERE NOT is_deleted AND keycloak_user_id = $1
		LIMIT 1
	`, sub).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	return id, err
}

func findAttachableEmployee(ctx context.Context, tx pgx.Tx, email string) (int64, error) {
	return findSingleUnlinkedByEmail(ctx, tx, `
		SELECT employee_id
		FROM employee
		WHERE NOT is_deleted
		  AND lower(COALESCE(email, '')) = lower($1)
		  AND NULLIF(BTRIM(COALESCE(keycloak_user_id, '')), '') IS NULL
		ORDER BY created_at DESC, employee_id DESC
	`, email)
}

func updateEmployee(ctx context.Context, tx pgx.Tx, id int64, sub, fullName, role string, officeID *int64, email string) error {
	_, err := tx.Exec(ctx, `
		UPDATE employee
		SET keycloak_user_id = $2,
			full_name = $3,
			role = $4,
			office_id = COALESCE($5, office_id),
			email = COALESCE(NULLIF($6, ''), email),
			last_login_at = now()
		WHERE employee_id = $1
	`, id, sub, fullName, role, officeID, email)
	return err
}

func findLinkedClient(ctx context.Context, tx pgx.Tx, sub string) (int64, error) {
	var id int64
	err := tx.QueryRow(ctx, `
		SELECT client_id
		FROM client
		WHERE NOT is_deleted AND keycloak_user_id = $1
		LIMIT 1
	`, sub).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, nil
	}
	return id, err
}

func findAttachableClient(ctx context.Context, tx pgx.Tx, email string) (int64, error) {
	return findSingleUnlinkedByEmail(ctx, tx, `
		SELECT client_id
		FROM client
		WHERE NOT is_deleted
		  AND lower(COALESCE(email, '')) = lower($1)
		  AND NULLIF(BTRIM(COALESCE(keycloak_user_id, '')), '') IS NULL
		ORDER BY created_at DESC, client_id DESC
	`, email)
}

func updateClient(ctx context.Context, tx pgx.Tx, id int64, sub, fullName, email string) error {
	_, err := tx.Exec(ctx, `
		UPDATE client
		SET keycloak_user_id = $2,
			full_name = $3,
			email = COALESCE(NULLIF($4, ''), email),
			last_login_at = now()
		WHERE client_id = $1
	`, id, sub, fullName, email)
	return err
}

func findSingleUnlinkedByEmail(ctx context.Context, tx pgx.Tx, query, email string) (int64, error) {
	email = strings.TrimSpace(email)
	if email == "" {
		return 0, nil
	}

	rows, err := tx.Query(ctx, query, email)
	if err != nil {
		return 0, err
	}
	defer rows.Close()

	var ids []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return 0, err
		}
		ids = append(ids, id)
		if len(ids) > 1 {
			return 0, nil
		}
	}
	if err := rows.Err(); err != nil {
		return 0, err
	}
	if len(ids) == 1 {
		return ids[0], nil
	}
	return 0, nil
}

func pickEmployeeRole(roles []string) string {
	order := []string{"chief", "admin", "lawyer", "consultant"}
	set := make(map[string]bool, len(roles))
	for _, role := range roles {
		set[strings.ToLower(strings.TrimSpace(role))] = true
	}
	for _, role := range order {
		if set[role] {
			return role
		}
	}
	return "consultant"
}
