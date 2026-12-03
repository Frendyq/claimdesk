package analytics

import (
	"encoding/json"
	"net/http"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) GetCaseStats(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	res, err := h.svc.GetCaseStats(r.Context(), q.Get("lawyer_id"), q.Get("insurance_id"), q.Get("stage_id"), q.Get("start_date"), q.Get("end_date"))
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetOverdue(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	count, err := h.svc.GetOverdueCount(r.Context(), q.Get("lawyer_id"), q.Get("start_date"), q.Get("end_date"))
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]int{"overdue_count": count})
}

func (h *Handler) GetLawyersWorkload(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	res, err := h.svc.GetLawyersWorkload(r.Context(), q.Get("start_date"), q.Get("end_date"))
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetApplicationConversion(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	res, err := h.svc.GetConversion(r.Context(), q.Get("start_date"), q.Get("end_date"))
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetStageDuration(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	res, err := h.svc.GetStageDuration(r.Context(), q.Get("start_date"), q.Get("end_date"))
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetMinDate(w http.ResponseWriter, r *http.Request) {
	minDate, err := h.svc.GetMinDate(r.Context())
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"min_date": minDate.Format("2006-01-02")})
}

func (h *Handler) GetInsuranceStats(w http.ResponseWriter, r *http.Request) {
	res, err := h.svc.GetInsuranceStats(r.Context())
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetFinanceStats(w http.ResponseWriter, r *http.Request) {
	res, err := h.svc.GetFinanceStats(r.Context())
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetInsuranceList(w http.ResponseWriter, r *http.Request) {
	res, err := h.svc.GetInsuranceList(r.Context())
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}

func (h *Handler) GetEmployeesList(w http.ResponseWriter, r *http.Request) {
	res, err := h.svc.GetEmployeesList(r.Context())
	if err != nil {
		http.Error(w, "Error: "+err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(res)
}