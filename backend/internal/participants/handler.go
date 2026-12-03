package participants

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) Upsert(w http.ResponseWriter, r *http.Request) {

	caseID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid case id")
		return
	}

	var req UpsertRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	if req.Status == "" {
		respond.Error(w, http.StatusBadRequest, "participant_status is required")
		return
	}

	p, err := h.svc.Upsert(r.Context(), caseID, req)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	respond.JSON(w, http.StatusOK, p)
}

// Прокси для List и Delete (оставляем как было)
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	caseID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	list, err := h.svc.ListByCaseID(r.Context(), caseID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	if list == nil {
		list = []*Participant{}
	}
	respond.JSON(w, http.StatusOK, list)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	caseID, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	pID, _ := strconv.ParseInt(chi.URLParam(r, "participantID"), 10, 64)
	if err := h.svc.Delete(r.Context(), caseID, pID); err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
