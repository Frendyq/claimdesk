package clients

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

type ListItem struct {
	ClientID        int64  `json:"client_id"`
	FullName        string `json:"full_name"`
	Phone           string `json:"phone"`
	IIN             string `json:"iin"`
	Email           string `json:"email"`
	VehicleInfo     string `json:"vehicle_info"`
	VehicleLocation string `json:"vehicle_location"`
	HasAccount      bool   `json:"has_account"`
}

func (r *Repository) Create(ctx context.Context, item ListItem, kID string) (int64, error) {
	var id int64
	query := `
		INSERT INTO client (full_name, phone, iin, email, vehicle_info, vehicle_location, keycloak_user_id, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, now())
		RETURNING client_id
	`
	err := r.db.QueryRow(ctx, query,
		item.FullName, item.Phone, item.IIN, item.Email,
		item.VehicleInfo, item.VehicleLocation, kID,
	).Scan(&id)
	return id, err
}

func (r *Repository) List(ctx context.Context, search string, limit int) ([]ListItem, error) {
	if limit <= 0 || limit > 50 {
		limit = 20
	}

	search = strings.TrimSpace(search)
	pattern := "%" + search + "%"
	rows, err := r.db.Query(ctx, `
		SELECT client_id,
		       full_name,
		       COALESCE(phone, ''),
		       COALESCE(iin, ''),
		       COALESCE(email, ''),
		       COALESCE(vehicle_info, ''),
		       COALESCE(vehicle_location, ''),
		       NULLIF(BTRIM(COALESCE(keycloak_user_id, '')), '') IS NOT NULL AS has_account
		FROM client
		WHERE NOT is_deleted
		  AND (
		    $1 = ''
		    OR full_name ILIKE $2
		    OR COALESCE(phone, '') ILIKE $2
		    OR COALESCE(iin, '') ILIKE $2
		    OR COALESCE(email, '') ILIKE $2
		  )
		ORDER BY (NULLIF(BTRIM(COALESCE(keycloak_user_id, '')), '') IS NOT NULL) DESC, created_at DESC, full_name ASC
		LIMIT $3
	`, search, pattern, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]ListItem, 0, limit)
	for rows.Next() {
		var item ListItem
		if err := rows.Scan(
			&item.ClientID,
			&item.FullName,
			&item.Phone,
			&item.IIN,
			&item.Email,
			&item.VehicleInfo,
			&item.VehicleLocation,
			&item.HasAccount,
		); err != nil {
			return nil, err
		}
		items = append(items, item)
	}

	return items, rows.Err()
}

func (r *Repository) GetByID(ctx context.Context, id int64) (map[string]any, error) {
	var res = make(map[string]any)
	var id_res int64
	var name, phone, iin, email, vehicleInfo, vehicleLocation string
	var hasAccount bool

	query := `
        SELECT client_id, full_name, COALESCE(phone, ''), COALESCE(iin, ''), COALESCE(email, ''), COALESCE(vehicle_info, ''), COALESCE(vehicle_location, ''), NULLIF(BTRIM(COALESCE(keycloak_user_id, '')), '') IS NOT NULL
        FROM client 
        WHERE client_id = $1
    `

	err := r.db.QueryRow(ctx, query, id).Scan(&id_res, &name, &phone, &iin, &email, &vehicleInfo, &vehicleLocation, &hasAccount)
	if err != nil {
		fmt.Printf("🔴 SQL Error in GetByID: %v\n", err)
		return nil, err
	}

	res["client_id"] = id_res
	res["full_name"] = name
	res["phone"] = phone
	res["iin"] = iin
	res["email"] = email
	res["vehicle_info"] = vehicleInfo
	res["vehicle_location"] = vehicleLocation
	res["has_account"] = hasAccount
	return res, nil
}

func (r *Repository) Update(ctx context.Context, id int64, name, phone, iin, email, vehicleInfo, vehicleLocation string) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	_, err = tx.Exec(ctx, `
        UPDATE client
        SET full_name=$1, phone=$2, iin=$3, email=$4, vehicle_info=$5, vehicle_location=$6
        WHERE client_id=$7`, name, phone, iin, email, vehicleInfo, vehicleLocation, id)
	if err != nil {
		return err
	}

	_, err = tx.Exec(ctx, `
        UPDATE case_participant
        SET full_name = NULLIF($1, ''),
            iin = NULLIF($2, ''),
            contact_phone = NULLIF($3, ''),
            email = NULLIF($4, ''),
            vehicle_info = NULLIF($5, ''),
            vehicle_location = NULLIF($6, '')
        WHERE client_id = $7`, name, iin, phone, email, vehicleInfo, vehicleLocation, id)
	if err != nil {
		return err
	}

	return tx.Commit(ctx)
}

// Получаем Keycloak ID клиента (если его нет - вернет пустую строку)
func (r *Repository) GetKeycloakID(ctx context.Context, id int64) (string, error) {
	var kID *string
	err := r.db.QueryRow(ctx, "SELECT keycloak_user_id FROM client WHERE client_id = $1", id).Scan(&kID)
	if err != nil {
		return "", err
	}
	if kID == nil {
		return "", nil
	} // Если в базе NULL, отдаем пустоту
	return *kID, nil
}

// Привязываем свежий Keycloak ID к существующему клиенту
func (r *Repository) AttachKeycloak(ctx context.Context, id int64, kID string) error {
	_, err := r.db.Exec(ctx, "UPDATE client SET keycloak_user_id = $1 WHERE client_id = $2", kID, id)
	return err
}
