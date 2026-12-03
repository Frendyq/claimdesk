package documents

import "time"

type FileObject struct {
	ID               int64     `json:"id"`
	Bucket           string    `json:"bucket"`
	ObjectKey        string    `json:"object_key"`
	OriginalFilename string    `json:"original_filename"`
	ContentType      string    `json:"content_type"`
	SizeBytes        int64     `json:"size_bytes"`
	UploadedBy       *int64    `json:"uploaded_by,omitempty"`
	UploadedClientID *int64    `json:"uploaded_client_id,omitempty"`
	UploaderType     string    `json:"uploader_type"`
	UploadedByName   string    `json:"uploaded_by_name,omitempty"`
	UploadedAt       time.Time `json:"uploaded_at"`
	DownloadURL      string    `json:"download_url,omitempty"` // Наша временная ссылка
}

type FileLink struct {
	LinkID     int64  `json:"link_id"`
	FileID     int64  `json:"file_id"`
	EntityType string `json:"entity_type"` // 'case' или 'application'
	EntityID   int64  `json:"entity_id"`
	DocType    string `json:"doc_type"` // ФОТО_ДТП и т.д.
}
