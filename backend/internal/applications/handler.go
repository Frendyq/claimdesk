package applications

import (
	"encoding/json"
	"fmt"
	"mime/multipart"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"claimdesk/internal/auth"
	"claimdesk/internal/documents"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	svc    *Service
	docSvc *documents.Service
}

func NewHandler(svc *Service, docSvc *documents.Service) *Handler {
	return &Handler{svc: svc, docSvc: docSvc}
}

// Create godoc
// @Summary      Создать заявку (публичный эндпоинт)
// @Description  Клиент заполняет форму на главной странице без авторизации
// @Tags         applications
// @Accept       json
// @Produce      json
// @Param        body body CreateRequest true "Данные заявки"
// @Success      201  {object}  Application
// @Failure      400  {object}  respond.ErrorResponse
// @Router       /applications [post]
func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	if strings.HasPrefix(r.Header.Get("Content-Type"), "multipart/form-data") {
		h.createMultipart(w, r)
		return
	}

	var req CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}
	app, err := h.svc.Create(r.Context(), req)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	respond.JSON(w, http.StatusCreated, app)
}

func (h *Handler) createMultipart(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(25 << 20); err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	req := CreateRequest{
		FullName:    strings.TrimSpace(r.FormValue("full_name")),
		Phone:       strings.TrimSpace(r.FormValue("phone")),
		Description: strings.TrimSpace(r.FormValue("description")),
	}

	files := collectMultipartFiles(r.MultipartForm)
	if len(files) > 0 && h.docSvc == nil {
		respond.Error(w, http.StatusServiceUnavailable, "file uploads are unavailable")
		return
	}

	app, err := h.svc.Create(r.Context(), req)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	docType := strings.TrimSpace(r.FormValue("doc_type"))
	for index, header := range files {
		file, err := header.Open()
		if err != nil {
			respond.Error(w, http.StatusInternalServerError, "failed to read uploaded file")
			return
		}

		objectKey := fmt.Sprintf(
			"applications/%d/%d-%d-%s",
			app.ID,
			time.Now().UnixNano(),
			index,
			filepath.Base(header.Filename),
		)

		err = h.docSvc.UploadAndLink(r.Context(), documents.UploadParams{
			File:         file,
			Filename:     header.Filename,
			Size:         header.Size,
			Type:         header.Header.Get("Content-Type"),
			ObjectKey:    objectKey,
			EntityType:   "application",
			EntityID:     app.ID,
			DocType:      docType,
			UserID:       0,
			ClientID:     nil,
			UploaderType: "client",
		})
		_ = file.Close()
		if err != nil {
			respond.Error(w, http.StatusInternalServerError, "failed to upload attached files")
			return
		}
	}

	respond.JSON(w, http.StatusCreated, app)
}

// List godoc
// @Summary      Список заявок
// @Tags         applications
// @Security     BearerAuth
// @Produce      json
// @Param        status query string false "Фильтр: new, reviewing, accepted, rejected"
// @Param        page   query int    false "Страница (default 1)"
// @Param        limit  query int    false "Записей на странице (default 20)"
// @Success      200  {object}  ListResponse
// @Failure      401  {string}  string
// @Router       /applications [get]
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	filter := ListFilter{
		Status: Status(q.Get("status")),
		Search: q.Get("q"),
	}
	if v, _ := strconv.Atoi(q.Get("page")); v > 0 {
		filter.Page = v
	}
	if v, _ := strconv.Atoi(q.Get("limit")); v > 0 {
		filter.Limit = v
	}

	apps, total, err := h.svc.List(r.Context(), filter)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "failed to list applications")
		return
	}
	respond.JSON(w, http.StatusOK, ListResponse{Data: apps, Total: total})
}

// GetByID godoc
// @Summary      Получить заявку по ID
// @Tags         applications
// @Security     BearerAuth
// @Produce      json
// @Param        id path int true "ID заявки"
// @Success      200  {object}  Application
// @Failure      404  {object}  respond.ErrorResponse
// @Router       /applications/{id} [get]
func (h *Handler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}
	app, err := h.svc.GetByID(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusNotFound, "application not found")
		return
	}
	respond.JSON(w, http.StatusOK, app)
}

func (h *Handler) ListDocuments(w http.ResponseWriter, r *http.Request) {
	if h.docSvc == nil {
		respond.Error(w, http.StatusServiceUnavailable, "documents service unavailable")
		return
	}

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	files, err := h.docSvc.GetFilesForEntity(r.Context(), "application", id)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.JSON(w, http.StatusOK, files)
}

// UpdateStatus godoc
// @Summary      Сменить статус заявки
// @Tags         applications
// @Security     BearerAuth
// @Accept       json
// @Param        id   path int              true "ID заявки"
// @Param        body body UpdateStatusRequest true "Новый статус"
// @Success      204
// @Failure      400  {object}  respond.ErrorResponse
// @Router       /applications/{id}/status [patch]
func (h *Handler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	var req UpdateStatusRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	// Используем пул из сервиса
	var employeeID int64
	err = h.svc.db.QueryRow(r.Context(),
		"SELECT employee_id FROM employee WHERE keycloak_user_id = $1",
		claims.Sub,
	).Scan(&employeeID)

	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "не удалось найти сотрудника в базе: "+err.Error())
		return
	}

	if err := h.svc.UpdateStatus(r.Context(), id, req.Status, employeeID); err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// Convert godoc
// @Summary      Конвертировать заявку в дело
// @Description  Создаёт дело и клиента, привязывает к заявке. Доступно: chief, lawyer
// @Tags         applications
// @Security     BearerAuth
// @Produce      json
// @Param        id path int true "ID заявки"
// @Success      201  {object}  ConvertResult
// @Failure      400  {object}  respond.ErrorResponse
// @Failure      404  {object}  respond.ErrorResponse
// @Router       /applications/{id}/convert [post]
func (h *Handler) Convert(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	result, err := h.svc.Convert(r.Context(), id, claims.Sub)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	respond.JSON(w, http.StatusCreated, result)
}

// ListResponse — обёртка для пагинации
type ListResponse struct {
	Data  []*Application `json:"data"`
	Total int            `json:"total"`
}

func collectMultipartFiles(form *multipart.Form) []*multipart.FileHeader {
	if form == nil {
		return nil
	}

	files := append([]*multipart.FileHeader{}, form.File["documents"]...)
	if len(files) == 0 {
		files = append(files, form.File["document"]...)
	}
	return files
}
