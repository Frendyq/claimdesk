package documents

import (
	"context"
	"fmt"
	"io"
	"strings"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"

	"claimdesk/internal/audit"
	"path/filepath"
)

type Service struct {
	repo      *Repository
	s3Client  *s3.Client
	presigner *s3.PresignClient
	bucket    string
	audit     *audit.Service
}

// Добавляем auditSvc в аргументы конструктора
func NewService(repo *Repository, auditSvc *audit.Service, endpoint, region, bucket, accessKey, secretKey string) (*Service, error) {
	cfg, err := config.LoadDefaultConfig(context.TODO(),
		config.WithRegion(region),
		config.WithCredentialsProvider(credentials.NewStaticCredentialsProvider(accessKey, secretKey, "")),
	)
	if err != nil {
		return nil, err
	}

	s3Client := s3.NewFromConfig(cfg, func(o *s3.Options) {
		o.BaseEndpoint = aws.String(endpoint)
		o.UsePathStyle = true
	})

	presignClient := s3.NewPresignClient(s3Client)

	return &Service{
		repo:      repo,
		s3Client:  s3Client,
		presigner: presignClient,
		bucket:    bucket,
		audit:     auditSvc,
	}, nil
}

type UploadParams struct {
	File         io.Reader
	Filename     string
	Size         int64
	Type         string
	ObjectKey    string
	EntityType   string
	EntityID     int64
	DocType      string
	UserID       int64
	ClientID     *int64
	UploaderType string
}

func (s *Service) UploadAndLink(ctx context.Context, p UploadParams) error {
	fmt.Printf("🔍 DOC SERVICE: Starting upload for entity %s (ID: %d) by user %d\n", p.EntityType, p.EntityID, p.UserID)

	// 1. Загрузка в S3
	_, err := s.s3Client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:      aws.String(s.bucket),
		Key:         aws.String(p.ObjectKey),
		Body:        p.File,
		ContentType: aws.String(p.Type),
	})
	if err != nil {
		return err
	}

	// 2. Сохранение в базу
	fileID, err := s.repo.SaveFile(ctx, FileObject{
		Bucket:           s.bucket,
		ObjectKey:        p.ObjectKey,
		OriginalFilename: p.Filename,
		ContentType:      p.Type,
		SizeBytes:        p.Size,
		UploadedBy:       int64PtrIfPositive(p.UserID),
		UploadedClientID: p.ClientID,
		UploaderType:     normalizeUploaderType(p.UploaderType),
	})
	if err != nil {
		return err
	}

	err = s.repo.LinkToFile(ctx, FileLink{
		FileID:     fileID,
		EntityType: p.EntityType,
		EntityID:   p.EntityID,
		DocType:    p.DocType,
	})

	// 3. ЛОГИРУЕМ (убрали строгую проверку типа сущности для теста)
	if err == nil && p.UserID != 0 {
		fmt.Printf("✅ DOC SERVICE: Logging upload for Case %d\n", p.EntityID)
		s.audit.Log(ctx, p.EntityID, p.UserID, audit.ActionDocUpload, nil, map[string]any{
			"info": "Загрузил документ",
			"new":  p.Filename,
		})
	} else {
		fmt.Printf("⚠️ DOC SERVICE: Skip logging. UserID: %d, Err: %v\n", p.UserID, err)
	}

	return err
}

func (s *Service) Delete(ctx context.Context, caseID, docID, actorID int64) error {
	fmt.Printf("🔍 DOC SERVICE: Deleting file %d from Case %d by user %d\n", docID, caseID, actorID)

	file, err := s.repo.GetByID(ctx, docID)
	if err != nil {
		return err
	}

	_, _ = s.s3Client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(s.bucket),
		Key:    aws.String(file.ObjectKey),
	})

	err = s.repo.Delete(ctx, caseID, docID)
	if err != nil {
		return err
	}

	if actorID != 0 {
		fmt.Printf("✅ DOC SERVICE: Logging delete for Case %d\n", caseID)
		s.audit.Log(ctx, caseID, actorID, audit.ActionDocDelete, file.OriginalFilename, map[string]any{
			"info": "Удалил документ",
			"new":  "Файл удален",
		})
	}
	return nil
}

// GenerateDownloadURL создает ссылку на 15 минут
// GenerateDownloadURL теперь знает, под каким именем файл должен скачаться
func (s *Service) GenerateDownloadURL(ctx context.Context, objectKey string, filename string) (string, error) {
	disposition := "attachment"
	contentType := "" // Новое поле для форсирования типа

	ext := strings.ToLower(filepath.Ext(filename))

	// Список того, что МЫ ХОТИМ смотреть в браузере
	if ext == ".pdf" || ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".webp" {
		disposition = "inline"
		if ext == ".pdf" {
			contentType = "application/pdf"
		}
	}

	input := &s3.GetObjectInput{
		Bucket: aws.String(s.bucket),
		Key:    aws.String(objectKey),
		// ГЛАВНЫЙ ФИКС:
		ResponseContentDisposition: aws.String(fmt.Sprintf("%s; filename=\"%s\"", disposition, filename)),
	}

	// Если это PDF, жестко говорим S3: "Отдавай это как PDF, а не как бинарник!"
	if contentType != "" {
		input.ResponseContentType = aws.String(contentType)
	}

	request, err := s.presigner.PresignGetObject(ctx, input, s3.WithPresignExpires(15*time.Minute))
	if err != nil {
		return "", err
	}
	return request.URL, nil
}

// GetFilesForEntity достает файлы и генерит для них ссылки
func (s *Service) GetFilesForEntity(ctx context.Context, entityType string, entityID int64) ([]FileObject, error) {
	files, err := s.repo.GetByEntityID(ctx, entityType, entityID)
	if err != nil {
		return nil, err
	}

	for i := range files {
		//  Передаем оригинальное имя файла из базы
		url, err := s.GenerateDownloadURL(ctx, files[i].ObjectKey, files[i].OriginalFilename)
		if err != nil {
			continue
		}
		files[i].DownloadURL = url
	}

	return files, nil
}

func int64PtrIfPositive(value int64) *int64 {
	if value <= 0 {
		return nil
	}
	v := value
	return &v
}

func normalizeUploaderType(value string) string {
	value = strings.TrimSpace(strings.ToLower(value))
	if value == "client" {
		return "client"
	}
	return "staff"
}
