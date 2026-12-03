package print

import (
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
)

// Handler — HTTP-прокси к print-service
type Handler struct {
	printServiceURL string // напр. "http://print-service:8082"
}

// NewHandler создаёт хендлер. URL берётся из env PRINT_SERVICE_URL.
func NewHandler(printServiceURL string) *Handler {
	return &Handler{printServiceURL: printServiceURL}
}

// PrintInsuranceClaim godoc
// @Summary      Скачать «Заявление о страховом событии»
// @Tags         print
// @Security     BearerAuth
// @Produce      application/pdf
// @Param        id path int true "ID дела"
// @Success      200 {file} binary
// @Router       /cases/{id}/print/insurance [get]
func (h *Handler) PrintInsuranceClaim(w http.ResponseWriter, r *http.Request) {
	h.proxy(w, r, "insurance")
}

// PrintDamageClaim godoc
// @Summary      Скачать «Заявление об определении размера вреда»
// @Tags         print
// @Security     BearerAuth
// @Produce      application/pdf
// @Param        id path int true "ID дела"
// @Success      200 {file} binary
// @Router       /cases/{id}/print/damage [get]
func (h *Handler) PrintDamageClaim(w http.ResponseWriter, r *http.Request) {
	h.proxy(w, r, "damage")
}

// proxy пересылает запрос в print-service и возвращает PDF
func (h *Handler) proxy(w http.ResponseWriter, r *http.Request, docType string) {
	caseID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		http.Error(w, "invalid case id", http.StatusBadRequest)
		return
	}

	// Строим URL к print-service
	target := fmt.Sprintf("%s/print/%s?case_id=%d", h.printServiceURL, docType, caseID)

	resp, err := http.Get(target) //nolint:noctx // таймаут из request context не нужен здесь
	if err != nil {
		slog.Error("print-service unavailable", "err", err)
		http.Error(w, "print service unavailable", http.StatusServiceUnavailable)
		return
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(resp.Body)
		http.Error(w, string(body), resp.StatusCode)
		return
	}

	// Пробрасываем заголовки и тело напрямую
	w.Header().Set("Content-Type", resp.Header.Get("Content-Type"))
	w.Header().Set("Content-Disposition", resp.Header.Get("Content-Disposition"))
	w.Header().Set("Content-Length", resp.Header.Get("Content-Length"))
	w.WriteHeader(http.StatusOK)
	_, _ = io.Copy(w, resp.Body)
}
