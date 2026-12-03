package office

import (
	"encoding/json"
	"net/http"
	"strconv"
	"github.com/go-chi/chi/v5"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	repo *Repository
}

func NewHandler(repo *Repository) *Handler {
	return &Handler{repo: repo}
}

type OfficeReq struct {
	Name string `json:"name"`
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.List(r.Context())
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	respond.JSON(w, http.StatusOK, list)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req OfficeReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}
	
	id, err := h.repo.Create(r.Context(), req.Name)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	respond.JSON(w, http.StatusCreated, map[string]int64{"office_id": id})
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	// 1. Парсим ID и проверяем, что это не мусор
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		respond.Error(w, http.StatusBadRequest, "валидный ID офиса в студию! 🧐")
		return
	}
	
	var req OfficeReq
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "кривой JSON, бро")
		return
	}

	if req.Name == "" {
		respond.Error(w, http.StatusBadRequest, "имя офиса не может быть пустым, как мой кошелек")
		return
	}

	// 2. ЛОВИМ ОБЪЕКТ! 
	off, err := h.repo.Update(r.Context(), id, req.Name)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	// 3. Возвращаем обновленный объект фронту
	respond.JSON(w, http.StatusOK, off)
}