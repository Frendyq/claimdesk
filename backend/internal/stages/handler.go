package stages

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"

	"claimdesk/internal/auth"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// Вспомогательная функция (без неё всё упадет!)
func (h *Handler) getActorID(r *http.Request) int64 {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		return 0
	}
	var empID int64
	// Ищем ID сотрудника в базе по его Keycloak Sub
	_ = h.svc.repo.db.QueryRow(r.Context(), "SELECT employee_id FROM employee WHERE keycloak_user_id = $1", claims.Sub).Scan(&empID)
	return empID
}

func (h *Handler) ListStages(w http.ResponseWriter, r *http.Request) {
	stages, err := h.svc.ListStages(r.Context())
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "failed to list stages")
		return
	}
	respond.JSON(w, http.StatusOK, stages)
}

func (h *Handler) AddUpdate(w http.ResponseWriter, r *http.Request) {
	caseID, err := strconv.ParseInt(chi.URLParam(r, "case_id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case_id")
		return
	}

	var req AddStageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	// Оставляем ОДИН вызов с правильным ID
	update, err := h.svc.AddUpdate(r.Context(), caseID, req, h.getActorID(r))
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	respond.JSON(w, http.StatusCreated, update)
}

func (h *Handler) UpdateUpdate(w http.ResponseWriter, r *http.Request) {
	updateID, err := strconv.ParseInt(chi.URLParam(r, "update_id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid update ID")
		return
	}

	var req struct {
		StageID   int64  `json:"stage_id"`
		EventDate string `json:"event_date"`
		Note      string `json:"note"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	// Передаем actorID шестым аргументом
	err = h.svc.UpdateUpdate(r.Context(), updateID, req.StageID, req.EventDate, req.Note, h.getActorID(r))
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) ListByCaseID(w http.ResponseWriter, r *http.Request) {
	caseID, err := strconv.ParseInt(chi.URLParam(r, "case_id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case_id")
		return
	}

	updates, err := h.svc.ListByCaseID(r.Context(), caseID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "failed to list stage updates")
		return
	}

	if updates == nil {
		updates = []*StageUpdate{}
	}

	respond.JSON(w, http.StatusOK, updates)
}
