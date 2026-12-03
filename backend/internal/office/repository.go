package office

import (
    "context"
    "fmt"
    "github.com/jackc/pgx/v5/pgxpool"
)

type Office struct {
    ID   int64  `json:"office_id"`
    Name string `json:"name"`
    City string `json:"city"`
}

type Repository struct {
    db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
    return &Repository{db: db}
}

// 1. Получаем список 
func (r *Repository) List(ctx context.Context) ([]Office, error) {
    q := `SELECT office_id, name, COALESCE(city, '') FROM office WHERE is_deleted = false ORDER BY name`
    
    rows, err := r.db.Query(ctx, q)
    if err != nil {
        return nil, fmt.Errorf("list offices: %w", err)
    }
    defer rows.Close()

    var list []Office
    for rows.Next() {
        var o Office
        if err := rows.Scan(&o.ID, &o.Name, &o.City); err != nil {
            return nil, fmt.Errorf("scan office: %w", err)
        }
        list = append(list, o)
    }
    return list, nil
}

// 2. Создаем (возвращаем ID, чтобы фронт знал, что всё ок)
func (r *Repository) Create(ctx context.Context, name string) (int64, error) {
    var id int64
    err := r.db.QueryRow(ctx, `
        INSERT INTO office (name, city) VALUES ($1, '') RETURNING office_id
    `, name).Scan(&id)
    if err != nil {
        return 0, fmt.Errorf("create office: %w", err)
    }
    return id, err
}

// 3. Переделаем Update, чтобы он возвращал объект и не боялся NULL
func (r *Repository) Update(ctx context.Context, id int64, name string) (*Office, error) {
	o := &Office{}
	q := `
		UPDATE office 
		SET name = $1 
		WHERE office_id = $2 
		RETURNING office_id, name, COALESCE(city, '')
	`
	err := r.db.QueryRow(ctx, q, name, id).Scan(&o.ID, &o.Name, &o.City)
	
	if err != nil {
		return nil, fmt.Errorf("ошибка в БД при апдейте: %w", err)
	}
	return o, nil
}