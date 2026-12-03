package clients

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

	clients, err := h.svc.List(r.Context(), strings.TrimSpace(r.URL.Query().Get("q")), limit)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	respond.JSON(w, http.StatusOK, clients)
}

func (h *Handler) GetByID(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	client, err := h.svc.GetByID(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusNotFound, "Client not found")
		return
	}
	respond.JSON(w, http.StatusOK, client)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var item ListItem
	if err := json.NewDecoder(r.Body).Decode(&item); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	// ВАЖНО: Весь движ с Keycloak (Email как логин, ИИН как пароль)
	// теперь спрятан внутри этого метода сервиса!
	id, err := h.svc.Create(r.Context(), item)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	respond.JSON(w, http.StatusCreated, map[string]int64{"client_id": id})
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	var req struct {
		FullName        string `json:"full_name"`
		Phone           string `json:"phone"`
		IIN             string `json:"iin"`
		Email           string `json:"email"`
		VehicleInfo     string `json:"vehicle_info"`
		VehicleLocation string `json:"vehicle_location"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	// Обновление через сервис
	err := h.svc.Update(r.Context(), id, req.FullName, req.Phone, req.IIN, req.Email, req.VehicleInfo, req.VehicleLocation)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
