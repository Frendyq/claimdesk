package cases

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

const selectFields = `
	case_id, case_number, service_percentage, district, case_type,
	accident_location, accident_datetime, client_id, case_status_id,
	lawyer_employee_id, office_id, insurance_company_id,
	gai_info, general_info, description, created_at, updated_at
`

func scanCase(row interface{ Scan(...any) error }) (*Case, error) {
	c := &Case{}
	return c, row.Scan(
		&c.ID, &c.CaseNumber, &c.ServicePercentage, &c.District, &c.CaseType,
		&c.AccidentLocation, &c.AccidentDatetime, &c.ClientID, &c.CaseStatusID,
		&c.LawyerEmployeeID, &c.OfficeID, &c.InsuranceCompanyID,
		&c.GaiInfo, &c.GeneralInfo, &c.Description, &c.CreatedAt, &c.UpdatedAt,
	)
}

func (r *Repository) Create(ctx context.Context, req CreateRequest) (*Case, error) {

	const q = `
        INSERT INTO cases (
            case_number, service_percentage, district, case_type,
            accident_location, accident_datetime, client_id, case_status_id,
            lawyer_employee_id, office_id, insurance_company_id,
            gai_info, general_info, description
        ) VALUES (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14
        )
        RETURNING case_id, created_at, updated_at -- Возвращаем только базу
    `

	var c Case
	c.CaseNumber = req.CaseNumber
	c.ServicePercentage = req.ServicePercentage
	c.District = req.District
	c.CaseType = req.CaseType
	c.AccidentLocation = req.AccidentLocation
	c.AccidentDatetime = req.AccidentDatetime
	c.ClientID = req.ClientID
	c.CaseStatusID = req.CaseStatusID
	c.LawyerEmployeeID = req.LawyerEmployeeID
	c.OfficeID = req.OfficeID
	c.InsuranceCompanyID = req.InsuranceCompanyID
	c.GaiInfo = req.GaiInfo
	c.GeneralInfo = req.GeneralInfo
	c.Description = req.Description

	err := r.db.QueryRow(ctx, q,
		req.CaseNumber, req.ServicePercentage, req.District, req.CaseType,
		req.AccidentLocation, req.AccidentDatetime, req.ClientID, req.CaseStatusID,
		req.LawyerEmployeeID, req.OfficeID, req.InsuranceCompanyID,
		req.GaiInfo, req.GeneralInfo, req.Description,
	).Scan(&c.ID, &c.CreatedAt, &c.UpdatedAt)

	if err != nil {
		return nil, err
	}

	return &c, nil
}

func (r *Repository) GetByID(ctx context.Context, id int64) (*Case, error) {

	q := `
        SELECT 
            c.case_id, c.case_number, c.service_percentage, c.district, c.case_type,
            c.accident_location, c.accident_datetime, c.client_id, c.case_status_id,
            c.lawyer_employee_id, c.office_id, c.insurance_company_id, c.gai_info,
            c.general_info, c.description, c.created_at, c.updated_at,
            COALESCE(o.name, '—') as office_name -- Магия: если NULL, будет прочерк
        FROM cases c
        LEFT JOIN office o ON c.office_id = o.office_id
        WHERE c.case_id = $1
    `

	var c Case
	err := r.db.QueryRow(ctx, q, id).Scan(
		&c.ID, &c.CaseNumber, &c.ServicePercentage, &c.District, &c.CaseType,
		&c.AccidentLocation, &c.AccidentDatetime, &c.ClientID, &c.CaseStatusID,
		&c.LawyerEmployeeID, &c.OfficeID, &c.InsuranceCompanyID, &c.GaiInfo,
		&c.GeneralInfo, &c.Description, &c.CreatedAt, &c.UpdatedAt,
		&c.OfficeName,
	)

	if err != nil {
		return nil, fmt.Errorf("case %d not found: %w", id, err)
	}
	return &c, nil
}

func (r *Repository) List(ctx context.Context, f ListFilter) ([]*Case, int, error) {
    if f.Limit <= 0 { f.Limit = 20 }
    if f.Page <= 0 { f.Page = 1 }
    offset := (f.Page - 1) * f.Limit

    where := "WHERE 1=1"
    args := []any{}
    n := 1

    // --- СТАНДАРТНЫЕ ФИЛЬТРЫ ---
    if f.StatusID != nil {
        where += fmt.Sprintf(" AND case_status_id = $%d", n)
        args = append(args, *f.StatusID); n++
    }
    if f.LawyerEmployeeID != nil {
        where += fmt.Sprintf(" AND lawyer_employee_id = $%d", n)
        args = append(args, *f.LawyerEmployeeID); n++
    }
    if f.InsuranceID != nil {
        where += fmt.Sprintf(" AND insurance_company_id = $%d", n)
        args = append(args, *f.InsuranceID); n++
    }

    // --- ВОЗВРАЩАЕМ ПОИСК (Тот самый выпиленный кусок)  ---
    if search := strings.TrimSpace(f.Search); search != "" {
        where += fmt.Sprintf(` AND (
            COALESCE(case_number, '') ILIKE $%d OR 
            COALESCE(case_type, '') ILIKE $%d OR 
            COALESCE(district, '') ILIKE $%d OR 
            COALESCE(accident_location, '') ILIKE $%d OR
            EXISTS (
                SELECT 1
                FROM client cl
                WHERE cl.client_id = cases.client_id
                  AND COALESCE(cl.phone, '') ILIKE $%d
            ) OR
            EXISTS (
                SELECT 1
                FROM case_participant cp
                WHERE cp.case_id = cases.case_id
                  AND COALESCE(cp.contact_phone, '') ILIKE $%d
            )
        )`, n, n, n, n, n, n)
        args = append(args, "%"+search+"%")
        n++
    }

    if phone := normalizePhoneSearch(f.ClientPhone); phone != "" {
        where += fmt.Sprintf(` AND (
            EXISTS (
                SELECT 1
                FROM client cl
                WHERE cl.client_id = cases.client_id
                  AND regexp_replace(COALESCE(cl.phone, ''), '[^0-9]+', '', 'g') ILIKE $%d
            ) OR
            EXISTS (
                SELECT 1
                FROM case_participant cp
                WHERE cp.case_id = cases.case_id
                  AND regexp_replace(COALESCE(cp.contact_phone, ''), '[^0-9]+', '', 'g') ILIKE $%d
            )
        )`, n, n)
        args = append(args, "%"+phone+"%")
        n++
    }

    if f.StartDate != "" && f.EndDate != "" {
        where += fmt.Sprintf(" AND created_at::date BETWEEN $%d AND $%d", n, n+1)
        args = append(args, f.StartDate, f.EndDate)
        n += 2
    }

    // --- ФИЛЬТР АРХИВА ---
    if f.ExcludeArchived && f.StatusID == nil && f.Search == "" {
        where += fmt.Sprintf(" AND case_status_id <> $%d", n)
        args = append(args, archivedCaseStatusID); n++
    }

    // --- ФИЛЬТР ПО ЭТАПАМ ---
    if f.StageID != nil {
        where += fmt.Sprintf(` AND (
            SELECT csu.stage_id 
            FROM case_stage_update csu 
            WHERE csu.case_id = cases.case_id 
            ORDER BY csu.created_at DESC 
            LIMIT 1
        ) = $%d`, n)
        args = append(args, *f.StageID); n++
    }

    var total int
    err := r.db.QueryRow(ctx, "SELECT COUNT(*) FROM cases "+where, args...).Scan(&total)
    if err != nil { return nil, 0, fmt.Errorf("count cases: %w", err) }

    q := fmt.Sprintf(`
        SELECT %s
        FROM cases
        %s
        ORDER BY created_at DESC
        LIMIT $%d OFFSET $%d`,
        selectFields, where, n, n+1,
    )

    args = append(args, f.Limit, offset)
    rows, err := r.db.Query(ctx, q, args...)
    if err != nil { return nil, 0, err }
    defer rows.Close()

    var result []*Case
    for rows.Next() {
        c, err := scanCase(rows) 
        if err != nil { return nil, 0, err }
        result = append(result, c)
    }
    return result, total, rows.Err()
}

func (r *Repository) Update(ctx context.Context, id int64, req UpdateRequest) (*Case, error) {
	const q = `
        UPDATE cases
        SET case_number = $1, 
            service_percentage = $2, 
            district = $3, 
            case_type = $4,
            accident_location = $5, 
            accident_datetime = $6, 
            insurance_company_id = $7,
            description = $8,
            general_info = $9,
            gai_info = $10,
            client_id = $11,
            updated_at = now()
        WHERE case_id = $12
        RETURNING case_id, case_number, service_percentage, district, case_type,
                  accident_location, accident_datetime, client_id, case_status_id,
                  lawyer_employee_id, office_id, insurance_company_id,
                  gai_info, general_info, description, created_at, updated_at
    `

	c := &Case{}

	err := r.db.QueryRow(ctx, q,
		req.CaseNumber, req.ServicePercentage, req.District, req.CaseType,
		req.AccidentLocation, req.AccidentDatetime, req.InsuranceCompanyID,
		req.Description, req.GeneralInfo, req.GaiInfo,
		req.ClientID,
		id,
	).Scan(
		&c.ID, &c.CaseNumber, &c.ServicePercentage, &c.District, &c.CaseType,
		&c.AccidentLocation, &c.AccidentDatetime, &c.ClientID, &c.CaseStatusID,
		&c.LawyerEmployeeID, &c.OfficeID, &c.InsuranceCompanyID,
		&c.GaiInfo, &c.GeneralInfo, &c.Description, &c.CreatedAt, &c.UpdatedAt,
	)

	if err != nil {
		return nil, fmt.Errorf("update case %d: %w", id, err)
	}

	return c, nil
}

func (r *Repository) UpdateStatus(ctx context.Context, id int64, statusID int64) error {
	tag, err := r.db.Exec(ctx,
		`UPDATE cases SET case_status_id = $1, updated_at = now() WHERE case_id = $2`,
		statusID, id,
	)
	if err != nil {
		return fmt.Errorf("update status: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("case %d not found", id)
	}
	return nil
}

func (r *Repository) Assign(ctx context.Context, id int64, lawyerID int64, officeID *int64) error {
	tag, err := r.db.Exec(ctx,
		`UPDATE cases
		 SET lawyer_employee_id = $1,
		     office_id = $2,
		     updated_at = now()
		 WHERE case_id = $3`,
		lawyerID, officeID, id,
	)
	if err != nil {
		return fmt.Errorf("assign case: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("case %d not found", id)
	}
	return nil
}

func (r *Repository) Delete(ctx context.Context, id int64) error {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin delete case transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	var orphanFileIDs []int64
	rows, err := tx.Query(ctx, `
		SELECT DISTINCT fo.file_id
		FROM file_objects fo
		JOIN file_links fl ON fl.file_id = fo.file_id
		WHERE fl.entity_type = 'case'
		  AND fl.entity_id = $1
		  AND NOT EXISTS (
			SELECT 1
			FROM file_links other
			WHERE other.file_id = fo.file_id
			  AND NOT (other.entity_type = 'case' AND other.entity_id = $1)
		  )
	`, id)
	if err != nil {
		return fmt.Errorf("load case files for delete: %w", err)
	}
	for rows.Next() {
		var fileID int64
		if err := rows.Scan(&fileID); err != nil {
			rows.Close()
			return fmt.Errorf("scan file id for delete: %w", err)
		}
		orphanFileIDs = append(orphanFileIDs, fileID)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return fmt.Errorf("iterate case files for delete: %w", err)
	}

	if _, err := tx.Exec(ctx, `UPDATE applications SET case_id = NULL WHERE case_id = $1`, id); err != nil {
		return fmt.Errorf("detach applications from case: %w", err)
	}

	if _, err := tx.Exec(ctx, `DELETE FROM file_links WHERE entity_type = 'case' AND entity_id = $1`, id); err != nil {
		return fmt.Errorf("delete case file links: %w", err)
	}

	if len(orphanFileIDs) > 0 {
		if _, err := tx.Exec(ctx, `DELETE FROM file_objects WHERE file_id = ANY($1)`, orphanFileIDs); err != nil {
			return fmt.Errorf("delete orphaned case files: %w", err)
		}
	}

	var hasCaseLogs bool
	if err := tx.QueryRow(ctx, `SELECT to_regclass('public.case_logs') IS NOT NULL`).Scan(&hasCaseLogs); err != nil {
		return fmt.Errorf("check case logs table: %w", err)
	}
	if hasCaseLogs {
		if _, err := tx.Exec(ctx, `DELETE FROM case_logs WHERE case_id = $1`, id); err != nil {
			return fmt.Errorf("delete case logs: %w", err)
		}
	}

	tag, err := tx.Exec(ctx, `DELETE FROM cases WHERE case_id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete case: %w", err)
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("case %d not found", id)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit delete case transaction: %w", err)
	}
	return nil
}

func normalizePhoneSearch(value string) string {
	var digits strings.Builder
	digits.Grow(len(value))
	for _, r := range value {
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
		}
	}
	return digits.String()
}
