package documents

import (
	"fmt"
	"net/http"
	"path/filepath"
	"strconv"

	"claimdesk/internal/auth"
	"claimdesk/internal/httpapi/respond"

	"github.com/go-chi/chi/v5"
)

type Handler struct {
	svc *Service
}

type caseAccess struct {
	ActorID  int64
	Staff    bool
	ClientID *int64
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) getActorID(r *http.Request) int64 {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		return 0
	}
	var empID int64
	// Берем реальный ID из базы по сабу из токена
	_ = h.svc.repo.db.QueryRow(r.Context(), "SELECT employee_id FROM employee WHERE keycloak_user_id = $1", claims.Sub).Scan(&empID)
	return empID
}

func isStaff(claims auth.Claims) bool {
	return claims.IsStaff()
}

func (h *Handler) resolveCaseAccess(r *http.Request, caseID int64) (caseAccess, error) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		return caseAccess{}, fmt.Errorf("unauthorized")
	}

	if isStaff(claims) {
		return caseAccess{ActorID: h.getActorID(r), Staff: true}, nil
	}

	var clientID int64
	if err := h.svc.repo.db.QueryRow(r.Context(),
		`SELECT client_id FROM client WHERE keycloak_user_id = $1`, claims.Sub,
	).Scan(&clientID); err != nil {
		return caseAccess{}, fmt.Errorf("forbidden")
	}

	var hasAccess bool
	if err := h.svc.repo.db.QueryRow(r.Context(), `
		SELECT EXISTS (
			SELECT 1
			FROM cases c
			LEFT JOIN case_participant cp ON cp.case_id = c.case_id AND cp.client_id = $2
			WHERE c.case_id = $1 AND (c.client_id = $2 OR cp.client_id = $2)
		)
	`, caseID, clientID).Scan(&hasAccess); err != nil || !hasAccess {
		return caseAccess{}, fmt.Errorf("forbidden")
	}

	return caseAccess{Staff: false, ClientID: &clientID}, nil
}

func (h *Handler) Upload(w http.ResponseWriter, r *http.Request) {
	caseIDStr := chi.URLParam(r, "id")
	caseID, err := strconv.ParseInt(caseIDStr, 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case id")
		return
	}

	access, err := h.resolveCaseAccess(r, caseID)
	if err != nil {
		respond.Error(w, http.StatusForbidden, err.Error())
		return
	}

	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	file, header, err := r.FormFile("document")
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	defer file.Close()

	docType := r.FormValue("doc_type")
	// Теперь берем РЕАЛЬНЫЙ айдишник из токена

	objectKey := fmt.Sprintf("cases/%d/%s", caseID, filepath.Base(header.Filename))

	err = h.svc.UploadAndLink(r.Context(), UploadParams{
		File:         file,
		Filename:     header.Filename,
		Size:         header.Size,
		Type:         header.Header.Get("Content-Type"),
		ObjectKey:    objectKey,
		EntityType:   "case",
		EntityID:     caseID,
		DocType:      docType,
		UserID:       access.ActorID,
		ClientID:     access.ClientID,
		UploaderType: map[bool]string{true: "staff", false: "client"}[access.Staff],
	})

	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.JSON(w, http.StatusOK, map[string]string{"status": "uploaded", "key": objectKey})
}

func (h *Handler) ListByCase(w http.ResponseWriter, r *http.Request) {
	caseIDStr := chi.URLParam(r, "id")
	caseID, err := strconv.ParseInt(caseIDStr, 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case id")
		return
	}

	if _, err = h.resolveCaseAccess(r, caseID); err != nil {
		respond.Error(w, http.StatusForbidden, err.Error())
		return
	}

	files, err := h.svc.GetFilesForEntity(r.Context(), "case", caseID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.JSON(w, http.StatusOK, files)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	caseID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case id")
		return
	}
	docID, err := strconv.ParseInt(chi.URLParam(r, "docID"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid document id")
		return
	}

	// Вызываем СЕРВИС и передаем туда ID юзера
	access, err := h.resolveCaseAccess(r, caseID)
	if err != nil {
		respond.Error(w, http.StatusForbidden, err.Error())
		return
	}
	if !access.Staff {
		respond.Error(w, http.StatusForbidden, "forbidden")
		return
	}

	if err := h.svc.Delete(r.Context(), caseID, docID, access.ActorID); err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
