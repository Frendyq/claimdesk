package print

import (
	"fmt"
	"net/http"
	"strconv"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// GET /print/insurance?case_id=42
func (h *Handler) PrintInsuranceClaim(w http.ResponseWriter, r *http.Request) {
	h.printDoc(w, r, "insurance_event_claim.html", "insurance_claim")
}

// GET /print/damage?case_id=42
func (h *Handler) PrintDamageClaim(w http.ResponseWriter, r *http.Request) {
	h.printDoc(w, r, "damage_assessment_claim.html", "damage_claim")
}

func (h *Handler) printDoc(w http.ResponseWriter, r *http.Request, templateName, filePrefix string) {
	caseID, err := strconv.ParseInt(r.URL.Query().Get("case_id"), 10, 64)
	if err != nil || caseID == 0 {
		http.Error(w, "case_id query param is required", http.StatusBadRequest)
		return
	}

	pdf, err := h.svc.GeneratePDF(r.Context(), caseID, templateName)
	if err != nil {
		http.Error(w, "failed to generate pdf: "+err.Error(), http.StatusInternalServerError)
		return
	}

	filename := fmt.Sprintf("%s_%d.pdf", filePrefix, caseID)
	w.Header().Set("Content-Type", "application/pdf")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	w.Header().Set("Content-Length", strconv.Itoa(len(pdf)))
	_, _ = w.Write(pdf)
}
