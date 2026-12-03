package documents

import (
	"context"
	"fmt"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

// SaveFile сохраняет метаданные файла и возвращает его ID
func (r *Repository) SaveFile(ctx context.Context, f FileObject) (int64, error) {
	query := `INSERT INTO file_objects (
                bucket, object_key, original_filename, content_type, size_bytes, uploaded_by, uploaded_client_id, uploader_type
              )
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
              RETURNING file_id`
	var id int64
	err := r.db.QueryRow(
		ctx,
		query,
		f.Bucket,
		f.ObjectKey,
		f.OriginalFilename,
		f.ContentType,
		f.SizeBytes,
		f.UploadedBy,
		f.UploadedClientID,
		f.UploaderType,
	).Scan(&id)
	return id, err
}

// LinkToFile привязывает файл к делу (case) или другому объекту
func (r *Repository) LinkToFile(ctx context.Context, l FileLink) error {
	query := `INSERT INTO file_links (file_id, entity_type, entity_id, doc_type) VALUES ($1, $2, $3, $4)`
	_, err := r.db.Exec(ctx, query, l.FileID, l.EntityType, l.EntityID, l.DocType)
	return err
}

// GetByEntityID достает все файлы, привязанные к объекту (например, к делу)
func (r *Repository) GetByEntityID(ctx context.Context, entityType string, entityID int64) ([]FileObject, error) {
	query := `SELECT
                fo.file_id,
                fo.bucket,
                fo.object_key,
                fo.original_filename,
                fo.content_type,
                fo.size_bytes,
                fo.uploaded_by,
                fo.uploaded_client_id,
                COALESCE(NULLIF(BTRIM(fo.uploader_type), ''), CASE WHEN fo.uploaded_client_id IS NOT NULL THEN 'client' ELSE 'staff' END),
                COALESCE(ec.full_name, cc.full_name, ''),
                fo.uploaded_at
              FROM file_objects fo
              JOIN file_links fl ON fo.file_id = fl.file_id
              LEFT JOIN employee ec ON ec.employee_id = fo.uploaded_by
              LEFT JOIN client cc ON cc.client_id = fo.uploaded_client_id
              WHERE fl.entity_type = $1 AND fl.entity_id = $2`
	rows, err := r.db.Query(ctx, query, entityType, entityID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var files []FileObject
	for rows.Next() {
		var f FileObject
		if err := rows.Scan(
			&f.ID,
			&f.Bucket,
			&f.ObjectKey,
			&f.OriginalFilename,
			&f.ContentType,
			&f.SizeBytes,
			&f.UploadedBy,
			&f.UploadedClientID,
			&f.UploaderType,
			&f.UploadedByName,
			&f.UploadedAt,
		); err != nil {
			return nil, err
		}
		files = append(files, f)
	}
	return files, nil
}

func (r *Repository) Delete(ctx context.Context, caseID, fileID int64) error {
	// Удаляем связь конкретного файла (file_id)
	// с конкретным делом (entity_id)
	const q = `DELETE FROM file_links WHERE file_id = $1 AND entity_id = $2`

	tag, err := r.db.Exec(ctx, q, fileID, caseID)
	if err != nil {
		return fmt.Errorf("ошибка удаления связи: %w", err)
	}

	// Если ничего не удалилось, попробуем поискать по link_id (на всякий случай)
	if tag.RowsAffected() == 0 {
		const q2 = `DELETE FROM file_links WHERE link_id = $1`
		_, err = r.db.Exec(ctx, q2, fileID)
		return err
	}

	return nil
}

func (r *Repository) GetByID(ctx context.Context, fileID int64) (*FileObject, error) {
	const q = `SELECT bucket, object_key, original_filename FROM file_objects WHERE file_id = $1`
	f := &FileObject{ID: fileID}
	err := r.db.QueryRow(ctx, q, fileID).Scan(&f.Bucket, &f.ObjectKey, &f.OriginalFilename)
	return f, err
}
