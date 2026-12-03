package httpapi

import (
	"encoding/json"
	"net/http"

	"github.com/jackc/pgx/v5/pgxpool"

	"claimdesk/internal/auth"
	"claimdesk/internal/profile"
)

type Handlers struct {
	db *pgxpool.Pool
}

func NewHandlers(db *pgxpool.Pool) *Handlers {
	return &Handlers{db: db}
}

type MeResponse struct {
	Username    string   `json:"username" example:"chief1"`
	Email       string   `json:"email" example:"chief1@gmail.com"`
	Roles       []string `json:"roles" example:"chief"`
	ProfileType string   `json:"profile_type" example:"employee"`
	ProfileID   int64    `json:"profile_id" example:"1"`
}

type ErrorResponse struct {
	Message string `json:"message" example:"invalid token"`
}

// Me godoc
// @Summary      Current user info + profile sync
// @Description  Returns JWT claims + creates/updates employee/client profile in Postgres
// @Tags         auth
// @Security     BearerAuth
// @Produce      json
// @Success      200  {object}  MeResponse
// @Failure      401  {string}  string
// @Failure      500  {string}  string
// @Router       /me [get]
func (h *Handlers) Me(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		http.Error(w, "no claims", http.StatusUnauthorized)
		return
	}

	c := profile.Claims{
		Sub:        claims.Sub,
		Email:      claims.Email,
		Username:   claims.PreferredUsername,
		FullName:   claims.Name,
		Roles:      claims.Roles(),
		OfficeName: claims.OfficeName,
	}

	res, err := profile.Ensure(r.Context(), h.db, c)
	if err != nil {
		http.Error(w, "profile ensure failed: "+err.Error(), http.StatusInternalServerError)
		return
	}

	out := MeResponse{
		Username:    c.Username,
		Email:       c.Email,
		Roles:       c.Roles,
		ProfileType: string(res.Type),
		ProfileID:   res.ID,
	}

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(out)
}

// Metrics godoc
// @Summary      Admin metrics example
// @Tags         admin
// @Security     BearerAuth
// @Produce      text/plain
// @Success      200  {string}  string  "only chief can see this"
// @Failure      401  {string}  string
// @Failure      403  {string}  string
// @Router       /admin/metrics [get]
func (h *Handlers) Metrics(w http.ResponseWriter, r *http.Request) {
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write([]byte("only chief can see this"))
}
