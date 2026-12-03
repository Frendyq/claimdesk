package cases

import (
	"encoding/json"
	"errors"
	"claimdesk/internal/auth"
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

// Вспомогательный метод: вытаскиваем ID сотрудника для логов
func (h *Handler) getActorID(r *http.Request) int64 {
	// 1. Проверяем, есть ли данные из Keycloak в контексте
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		println("🚨 DEBUG: Токен НЕ найден в контексте! Проверь, стоит ли r.Use(am.RequireAuth) в роутах.")
		return 0
	}
	println("🔍 DEBUG: Нашел Keycloak Sub:", claims.Sub)

	var empID int64
	// 2. Ищем в твоей таблице employee ID этого человека
	err := h.svc.repo.db.QueryRow(r.Context(), "SELECT employee_id FROM employee WHERE keycloak_user_id = $1", claims.Sub).Scan(&empID)
	if err != nil {
		println("🚨 DEBUG: Сотрудник с таким Sub НЕ найден в БД:", err.Error())
		return 0
	}

	println("✅ DEBUG: Нашел ActorID в базе:", empID)
	return empID
}

// Новый метод: отдать историю логов на фронтенд
func (h *Handler) GetCaseLogs(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	logs, err := h.svc.GetLogs(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	respond.JSON(w, http.StatusOK, logs)
}

func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	var req CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	if !claims.HasRole("chief") {
		var empID int64
		err := h.svc.repo.db.QueryRow(r.Context(), "SELECT employee_id FROM employee WHERE keycloak_user_id = $1", claims.Sub).Scan(&empID)
		if err == nil {
			req.LawyerEmployeeID = &empID
		}
	}

	// Передаем ID того, кто создает (actorID)
	c, err := h.svc.Create(r.Context(), req, h.getActorID(r))
	if err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	respond.JSON(w, http.StatusCreated, c)
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	f := ListFilter{
		ExcludeArchived: true,
		Search:          q.Get("q"),
		ClientPhone:     q.Get("client_phone"),
		StartDate:       q.Get("start_date"),
		EndDate:         q.Get("end_date"),
	}

	if v, err := strconv.ParseInt(q.Get("status_id"), 10, 64); err == nil {
		f.StatusID = &v
		f.ExcludeArchived = false
	}
	if v, err := strconv.ParseInt(q.Get("insurance_id"), 10, 64); err == nil {
		f.InsuranceID = &v
	}
	if v, err := strconv.ParseInt(q.Get("stage_id"), 10, 64); err == nil {
		f.StageID = &v
	}
	if v, _ := strconv.Atoi(q.Get("page")); v > 0 {
		f.Page = v
	}
	if v, _ := strconv.Atoi(q.Get("limit")); v > 0 {
		f.Limit = v
	}
	if v, err := strconv.ParseInt(q.Get("lawyer_id"), 10, 64); err == nil {
		f.LawyerEmployeeID = &v
	}

	cases, total, err := h.svc.List(r.Context(), f)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, "failed to list cases")
		return
	}

	respond.JSON(w, http.StatusOK, ListResponse{Data: cases, Total: total})
}

func (h *Handler) GetByID(w http.ResponseWriter, r *http.Request) {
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

	if !claims.IsStaff() {
		var clientID int64
		if err := h.svc.repo.db.QueryRow(r.Context(),
			`SELECT client_id FROM client WHERE keycloak_user_id = $1`, claims.Sub,
		).Scan(&clientID); err != nil {
			respond.Error(w, http.StatusForbidden, "access denied")
			return
		}

		c, err := h.svc.GetByIDForClient(r.Context(), id, clientID)
		if err != nil {
			if err.Error() == "forbidden" {
				respond.Error(w, http.StatusForbidden, "access denied")
				return
			}
			respond.Error(w, http.StatusNotFound, "case not found")
			return
		}
		respond.JSON(w, http.StatusOK, c)
		return
	}

	c, err := h.svc.GetByID(r.Context(), id)
	if err != nil {
		respond.Error(w, http.StatusNotFound, "case not found")
		return
	}
	respond.JSON(w, http.StatusOK, c)
}

func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	var req UpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		println("🚨 DEBUG: Ошибка в JSON фронтенда:", err.Error())
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}

	// Узнаем, кто делает запрос
	actorID := h.getActorID(r)
	println("🔍 DEBUG: Вызываю Service.Update для дела", id, "от лица юзера", actorID)

	// Передаем всё в сервис
	c, err := h.svc.Update(r.Context(), id, req, actorID)
	if err != nil {
		println("🚨 DEBUG: Ошибка из Service.Update:", err.Error())
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	println("🎉 DEBUG: Всё чётко, дело обновлено!")
	respond.JSON(w, http.StatusOK, c)
}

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
	// Передаем actorID
	if err := h.svc.UpdateStatusWithAccess(r.Context(), id, req.StatusID, h.getActorID(r), claims.HasRole("chief")); err != nil {
		if errors.Is(err, ErrArchiveRequiresChief) {
			respond.Error(w, http.StatusForbidden, err.Error())
			return
		}
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Assign(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}
	var req AssignRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid json")
		return
	}
	// Передаем actorID
	if err := h.svc.Assign(r.Context(), id, req.LawyerEmployeeID, h.getActorID(r)); err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	if err := h.svc.Delete(r.Context(), id); err != nil {
		respond.Error(w, http.StatusBadRequest, err.Error())
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
