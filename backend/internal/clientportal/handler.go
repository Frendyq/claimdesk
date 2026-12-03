package clientportal

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"claimdesk/internal/auth"
	"claimdesk/internal/httpapi/respond"
)

type Handler struct {
	db *pgxpool.Pool
}

func NewHandler(db *pgxpool.Pool) *Handler {
	return &Handler{db: db}
}

// ClientProfile — данные клиента для ответа
type ClientProfile struct {
	ClientID        int64  `json:"client_id"`
	FullName        string `json:"full_name"`
	Phone           string `json:"phone"`
	IIN             string `json:"iin"`
	Email           string `json:"email"`
	VehicleInfo     string `json:"vehicle_info"`
	VehicleLocation string `json:"vehicle_location"`
	CreatedAt       string `json:"created_at"`
}

// GetMyProfile godoc
// @Summary      Профиль текущего клиента
// @Tags         client-portal
// @Security     BearerAuth
// @Produce      json
// @Success      200 {object} ClientProfile
// @Failure      404 {string} string
// @Router       /me/client [get]
func (h *Handler) GetMyProfile(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	var p ClientProfile
	var createdAt time.Time
	err := h.db.QueryRow(r.Context(), `
		SELECT client_id, COALESCE(full_name,''), COALESCE(phone,''), COALESCE(iin,''), COALESCE(email,''), COALESCE(vehicle_info,''), COALESCE(vehicle_location,''), created_at
		FROM client WHERE keycloak_user_id = $1
	`, claims.Sub).Scan(&p.ClientID, &p.FullName, &p.Phone, &p.IIN, &p.Email, &p.VehicleInfo, &p.VehicleLocation, &createdAt)

	if err != nil {
		respond.Error(w, http.StatusNotFound, "client profile not found")
		return
	}
	p.CreatedAt = createdAt.Format(time.RFC3339)
	respond.JSON(w, http.StatusOK, p)
}

// UpdateMyProfile godoc
// @Summary      Обновить профиль текущего клиента
// @Tags         client-portal
// @Security     BearerAuth
// @Accept       json
// @Success      204
// @Router       /me/client [put]
func (h *Handler) UpdateMyProfile(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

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

	tx, err := h.db.Begin(r.Context())
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer tx.Rollback(r.Context())

	var clientID int64
	err = tx.QueryRow(r.Context(), `
		UPDATE client
		SET full_name=$1, phone=$2, iin=$3, email=$4, vehicle_info=$5, vehicle_location=$6
		WHERE keycloak_user_id = $7
		RETURNING client_id
	`, req.FullName, req.Phone, req.IIN, req.Email, req.VehicleInfo, req.VehicleLocation, claims.Sub).Scan(&clientID)
	if err != nil {
		respond.Error(w, http.StatusNotFound, "client not found")
		return
	}

	_, err = tx.Exec(r.Context(), `
		UPDATE case_participant
		SET full_name = NULLIF($1, ''),
			iin = NULLIF($2, ''),
			contact_phone = NULLIF($3, ''),
			email = NULLIF($4, ''),
			vehicle_info = NULLIF($5, ''),
			vehicle_location = NULLIF($6, '')
		WHERE client_id = $7
	`, req.FullName, req.IIN, req.Phone, req.Email, req.VehicleInfo, req.VehicleLocation, clientID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// CaseSummary — краткие данные дела для клиента
type CaseSummary struct {
	CaseID            int64   `json:"case_id"`
	CaseNumber        *string `json:"case_number"`
	CaseType          *string `json:"case_type"`
	District          *string `json:"district"`
	AccidentLocation  *string `json:"accident_location"`
	AccidentDatetime  *string `json:"accident_datetime"`
	CaseStatusID      int64   `json:"case_status_id"`
	ParticipantStatus string  `json:"participant_status"`
	InsuranceName     string  `json:"insurance_name"`
	LawyerName        string  `json:"lawyer_name"`
	CreatedAt         string  `json:"created_at"`
	UpdatedAt         string  `json:"updated_at"`
}

type CaseDetail struct {
	CaseID            int64    `json:"case_id"`
	CaseNumber        *string  `json:"case_number"`
	ServicePercentage *float64 `json:"service_percentage"`
	District          *string  `json:"district"`
	CaseType          *string  `json:"case_type"`
	AccidentLocation  *string  `json:"accident_location"`
	AccidentDatetime  *string  `json:"accident_datetime"`
	CaseStatusID      int64    `json:"case_status_id"`
	CaseStatusName    string   `json:"case_status_name"`
	ParticipantStatus string   `json:"participant_status"`
	InsuranceName     string   `json:"insurance_name"`
	LawyerName        string   `json:"lawyer_name"`
	OfficeName        string   `json:"office_name"`
	GaiInfo           *string  `json:"gai_info"`
	GeneralInfo       *string  `json:"general_info"`
	Description       *string  `json:"description"`
	CreatedAt         string   `json:"created_at"`
	UpdatedAt         string   `json:"updated_at"`
}

// GetMyCases godoc
// @Summary      Список дел текущего клиента
// @Tags         client-portal
// @Security     BearerAuth
// @Produce      json
// @Success      200 {array} CaseSummary
// @Router       /me/cases [get]
func (h *Handler) GetMyCases(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	// Находим client_id по keycloak sub
	var clientID int64
	if err := h.db.QueryRow(r.Context(),
		`SELECT client_id FROM client WHERE keycloak_user_id = $1`, claims.Sub,
	).Scan(&clientID); err != nil {
		respond.JSON(w, http.StatusOK, []CaseSummary{})
		return
	}

	rows, err := h.db.Query(r.Context(), `
		SELECT
			c.case_id, c.case_number, c.case_type, c.district,
			c.accident_location, c.accident_datetime,
			c.case_status_id,
			COALESCE(cp.participant_status, '') as participant_status,
			COALESCE(ic.name, '') as insurance_name,
			COALESCE(e.full_name, '') as lawyer_name,
			c.created_at, c.updated_at
		FROM cases c
		LEFT JOIN case_participant cp ON c.case_id = cp.case_id AND cp.client_id = $1
		LEFT JOIN insurance_company ic ON c.insurance_company_id = ic.insurance_company_id
		LEFT JOIN employee e ON c.lawyer_employee_id = e.employee_id
		WHERE c.client_id = $1 OR cp.client_id = $1
		ORDER BY c.created_at DESC
	`, clientID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer rows.Close()

	var result []CaseSummary
	for rows.Next() {
		var cs CaseSummary
		var accDT *time.Time
		var createdAt, updatedAt time.Time
		if err := rows.Scan(
			&cs.CaseID, &cs.CaseNumber, &cs.CaseType, &cs.District,
			&cs.AccidentLocation, &accDT, &cs.CaseStatusID, &cs.ParticipantStatus,
			&cs.InsuranceName, &cs.LawyerName,
			&createdAt, &updatedAt,
		); err != nil {
			continue
		}
		if accDT != nil {
			s := accDT.Format(time.RFC3339)
			cs.AccidentDatetime = &s
		}
		cs.CreatedAt = createdAt.Format(time.RFC3339)
		cs.UpdatedAt = updatedAt.Format(time.RFC3339)
		result = append(result, cs)
	}
	if result == nil {
		result = []CaseSummary{}
	}
	respond.JSON(w, http.StatusOK, result)
}

// GetMyCase godoc — одно дело клиента (read-only)
// @Router /me/cases/{id} [get]
func (h *Handler) GetMyCase(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		respond.Error(w, http.StatusUnauthorized, "no claims")
		return
	}

	caseID, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		respond.Error(w, http.StatusBadRequest, "invalid id")
		return
	}

	var clientID int64
	if err := h.db.QueryRow(r.Context(),
		`SELECT client_id FROM client WHERE keycloak_user_id = $1`, claims.Sub,
	).Scan(&clientID); err != nil {
		respond.Error(w, http.StatusForbidden, "forbidden")
		return
	}

	// Проверка, что дело принадлежит этому клиенту
	var hasAccess bool
	if err := h.db.QueryRow(r.Context(), `
		SELECT EXISTS (
			SELECT 1
			FROM cases c
			LEFT JOIN case_participant cp ON cp.case_id = c.case_id AND cp.client_id = $2
			WHERE c.case_id = $1 AND (c.client_id = $2 OR cp.client_id = $2)
		)
	`, caseID, clientID).Scan(&hasAccess); err != nil || !hasAccess {
		respond.Error(w, http.StatusForbidden, "forbidden")
		return
	}

	var cs CaseDetail
	var accDT *time.Time
	var createdAt, updatedAt time.Time
	err = h.db.QueryRow(r.Context(), `
		SELECT
			c.case_id, c.case_number, c.service_percentage, c.case_type, c.district,
			c.accident_location, c.accident_datetime,
			c.case_status_id,
			COALESCE(cst.name, '') as case_status_name,
			COALESCE(cp.participant_status, '') as participant_status,
			COALESCE(ic.name, '') as insurance_name,
			COALESCE(e.full_name, '') as lawyer_name,
			COALESCE(o.name, '') as office_name,
			c.gai_info,
			c.general_info,
			c.description,
			c.created_at, c.updated_at
		FROM cases c
		LEFT JOIN case_participant cp ON c.case_id = cp.case_id AND cp.client_id = $2
		LEFT JOIN case_status cst ON c.case_status_id = cst.case_status_id
		LEFT JOIN insurance_company ic ON c.insurance_company_id = ic.insurance_company_id
		LEFT JOIN employee e ON c.lawyer_employee_id = e.employee_id
		LEFT JOIN office o ON c.office_id = o.office_id
		WHERE c.case_id = $1
	`, caseID, clientID).Scan(
		&cs.CaseID, &cs.CaseNumber, &cs.ServicePercentage, &cs.CaseType, &cs.District,
		&cs.AccidentLocation, &accDT, &cs.CaseStatusID, &cs.CaseStatusName, &cs.ParticipantStatus,
		&cs.InsuranceName, &cs.LawyerName, &cs.OfficeName, &cs.GaiInfo, &cs.GeneralInfo, &cs.Description,
		&createdAt, &updatedAt,
	)
	if err != nil {
		respond.Error(w, http.StatusNotFound, "case not found")
		return
	}
	if accDT != nil {
		s := accDT.Format(time.RFC3339)
		cs.AccidentDatetime = &s
	}
	cs.CreatedAt = createdAt.Format(time.RFC3339)
	cs.UpdatedAt = updatedAt.Format(time.RFC3339)

	// Добавление этапов
	type stageRow struct {
		StageName string `json:"stage_name"`
		EventDate string `json:"event_date,omitempty"`
		Note      string `json:"note,omitempty"`
		CreatedAt string `json:"created_at"`
	}
	stageRows, _ := h.db.Query(r.Context(), `
		SELECT s.name, COALESCE(csu.event_date::text,''), COALESCE(csu.note,''), csu.created_at
		FROM case_stage_update csu
		JOIN stage s ON csu.stage_id = s.stage_id
		WHERE csu.case_id = $1
		ORDER BY csu.created_at
	`, caseID)

	var stages []stageRow
	if stageRows != nil {
		defer stageRows.Close()
		for stageRows.Next() {
			var sr stageRow
			var sat time.Time
			stageRows.Scan(&sr.StageName, &sr.EventDate, &sr.Note, &sat)
			sr.CreatedAt = sat.Format(time.RFC3339)
			stages = append(stages, sr)
		}
	}

	respond.JSON(w, http.StatusOK, map[string]any{
		"case":   cs,
		"stages": stages,
	})
}

// GetMyCaseDocuments — список файлов дела клиента
// @Router /me/cases/{id}/documents [get]
func (h *Handler) GetMyCaseDocuments(w http.ResponseWriter, r *http.Request) {
	clientID, caseID, err := h.resolveClientCase(r)
	if err != nil {
		respond.Error(w, http.StatusForbidden, err.Error())
		return
	}
	_ = clientID

	rows, err := h.db.Query(r.Context(), `
		SELECT
			fo.file_id,
			fo.original_filename,
			fo.size_bytes,
			COALESCE(fl.doc_type,''),
			COALESCE(NULLIF(BTRIM(fo.uploader_type), ''), CASE WHEN fo.uploaded_client_id IS NOT NULL THEN 'client' ELSE 'staff' END) AS uploader_type,
			COALESCE(ec.full_name, cc.full_name, '') AS uploaded_by_name,
			fo.uploaded_at
		FROM file_objects fo
		JOIN file_links fl ON fo.file_id = fl.file_id
		LEFT JOIN employee ec ON ec.employee_id = fo.uploaded_by
		LEFT JOIN client cc ON cc.client_id = fo.uploaded_client_id
		WHERE fl.entity_type='case' AND fl.entity_id=$1
		ORDER BY fo.uploaded_at DESC
	`, caseID)
	if err != nil {
		respond.Error(w, http.StatusInternalServerError, err.Error())
		return
	}
	defer rows.Close()

	type docRow struct {
		ID               int64  `json:"id"`
		OriginalFilename string `json:"original_filename"`
		SizeBytes        int64  `json:"size_bytes"`
		DocType          string `json:"doc_type"`
		UploaderType     string `json:"uploader_type"`
		UploadedByName   string `json:"uploaded_by_name"`
		CreatedAt        string `json:"created_at"`
	}
	var docs []docRow
	for rows.Next() {
		var d docRow
		var cat time.Time
		rows.Scan(&d.ID, &d.OriginalFilename, &d.SizeBytes, &d.DocType, &d.UploaderType, &d.UploadedByName, &cat)
		d.CreatedAt = cat.Format(time.RFC3339)
		docs = append(docs, d)
	}
	if docs == nil {
		docs = []docRow{}
	}
	respond.JSON(w, http.StatusOK, docs)
}

// resolveClientCase — проверка, что дело принадлежит текущему клиенту
func (h *Handler) resolveClientCase(r *http.Request) (clientID int64, caseID int64, err error) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		return 0, 0, fmt.Errorf("unauthorized")
	}

	caseID, err = strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		return 0, 0, fmt.Errorf("invalid case id")
	}

	if err = h.db.QueryRow(r.Context(),
		`SELECT client_id FROM client WHERE keycloak_user_id = $1`, claims.Sub,
	).Scan(&clientID); err != nil {
		return 0, 0, fmt.Errorf("client not found")
	}

	var hasAccess bool
	if err = h.db.QueryRow(r.Context(), `
		SELECT EXISTS (
			SELECT 1
			FROM cases c
			LEFT JOIN case_participant cp ON cp.case_id = c.case_id AND cp.client_id = $2
			WHERE c.case_id = $1 AND (c.client_id = $2 OR cp.client_id = $2)
		)
	`, caseID, clientID).Scan(&hasAccess); err != nil || !hasAccess {
		return 0, 0, fmt.Errorf("forbidden")
	}
	return clientID, caseID, nil
}
