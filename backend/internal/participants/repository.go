package participants

import (
	"context"
	"fmt"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Repository struct {
	db *pgxpool.Pool
}

func NewRepository(db *pgxpool.Pool) *Repository {
	return &Repository{db: db}
}

func (r *Repository) ListByCaseID(ctx context.Context, caseID int64) ([]*Participant, error) {
	const q = `
		SELECT participant_id, case_id, client_id,
			COALESCE(participant_order, ''),
			COALESCE(participant_status, ''),
			full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone
		FROM case_participant
		WHERE case_id = $1
		ORDER BY participant_id
	`
	rows, err := r.db.Query(ctx, q, caseID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []*Participant
	for rows.Next() {
		p := &Participant{}
		if err := rows.Scan(
			&p.ID, &p.CaseID, &p.ClientID, &p.Order, &p.Status,
			&p.FullName, &p.IIN, &p.Email, &p.OwnerName,
			&p.VehicleInfo, &p.VehicleLocation, &p.ContactPhone,
		); err != nil {
			return nil, err
		}
		result = append(result, p)
	}
	return result, rows.Err()
}

func (r *Repository) Upsert(ctx context.Context, caseID int64, req UpsertRequest) (*Participant, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin participant transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	merged := req
	merged.Status = normalizeParticipantStatus(merged.Status)
	merged.Order = resolveParticipantOrder(merged.Order, merged.Status)

	if req.ClientID != nil && *req.ClientID > 0 {
		var fullName, iin, phone, email, vehicleInfo, vehicleLocation string
		err = tx.QueryRow(ctx, `
			SELECT
				COALESCE(full_name, ''),
				COALESCE(iin, ''),
				COALESCE(phone, ''),
				COALESCE(email, ''),
				COALESCE(vehicle_info, ''),
				COALESCE(vehicle_location, '')
			FROM client
			WHERE client_id = $1
		`, *req.ClientID).Scan(&fullName, &iin, &phone, &email, &vehicleInfo, &vehicleLocation)
		if err != nil {
			return nil, fmt.Errorf("load client for participant: %w", err)
		}

		merged.FullName = preferStringPtr(req.FullName, fullName)
		merged.IIN = preferStringPtr(req.IIN, iin)
		merged.Email = preferStringPtr(req.Email, email)
		merged.OwnerName = preferStringPtr(req.OwnerName, firstNonEmptyValue(fullName, derefString(req.FullName)))
		merged.VehicleInfo = preferStringPtr(req.VehicleInfo, vehicleInfo)
		merged.VehicleLocation = preferStringPtr(req.VehicleLocation, vehicleLocation)
		merged.ContactPhone = preferStringPtr(req.ContactPhone, phone)
	}

	if merged.OwnerName == nil {
		merged.OwnerName = merged.FullName
	}

	var p *Participant
	if req.ClientID != nil && *req.ClientID > 0 {
		p, err = r.upsertClientParticipant(ctx, tx, caseID, *req.ClientID, merged)
		if err != nil {
			return nil, err
		}
	} else {
		p, err = r.upsertParticipantByStatus(ctx, tx, caseID, merged)
		if err != nil {
			return nil, err
		}
	}

	if req.ClientID != nil && *req.ClientID > 0 {
		_, err = tx.Exec(ctx, `
			UPDATE client
			SET full_name = COALESCE($2, full_name),
				iin = COALESCE($3, iin),
				phone = COALESCE($4, phone),
				email = COALESCE($5, email),
				vehicle_info = COALESCE($6, vehicle_info),
				vehicle_location = COALESCE($7, vehicle_location)
			WHERE client_id = $1`,
			*req.ClientID, merged.FullName, merged.IIN, merged.ContactPhone, merged.Email, merged.VehicleInfo, merged.VehicleLocation,
		)
		if err != nil {
			return nil, fmt.Errorf("sync client from participant: %w", err)
		}

		if _, err = tx.Exec(ctx, `
        UPDATE cases
        SET client_id = $2,
            updated_at = now()
        WHERE case_id = $1 AND client_id IS NULL
    `, caseID, *req.ClientID); err != nil {
        return nil, fmt.Errorf("attach client to case: %w", err)
    }
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit participant transaction: %w", err)
	}

	return p, nil
}

func (r *Repository) upsertParticipantByStatus(ctx context.Context, tx pgx.Tx, caseID int64, req UpsertRequest) (*Participant, error) {

	existing, _ := r.findParticipantByStatus(ctx, tx, caseID, req.Status)
	
	if existing != nil && existing.ClientID != nil && (req.ClientID == nil || *req.ClientID == 0) {
		return nil, fmt.Errorf("ошибка: статус %s уже занят основным клиентом. Нельзя его затереть!", req.Status)
	}

	const q = `
		INSERT INTO case_participant
			(case_id, client_id, participant_order, participant_status, full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
		ON CONFLICT (case_id, participant_status) DO UPDATE SET
			client_id         = COALESCE(EXCLUDED.client_id, case_participant.client_id),
			participant_order = EXCLUDED.participant_order,
			full_name         = EXCLUDED.full_name,
			iin               = EXCLUDED.iin,
			email             = EXCLUDED.email,
			owner_name        = EXCLUDED.owner_name,
			vehicle_info      = EXCLUDED.vehicle_info,
			vehicle_location  = EXCLUDED.vehicle_location,
			contact_phone     = EXCLUDED.contact_phone
		RETURNING participant_id, case_id, client_id,
			COALESCE(participant_order,''), COALESCE(participant_status,''),
			full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone
	`
	p := &Participant{}
	err := tx.QueryRow(ctx, q,
		caseID, req.ClientID, req.Order, req.Status, req.FullName, req.IIN,
		req.Email, req.OwnerName, req.VehicleInfo, req.VehicleLocation, req.ContactPhone,
	).Scan(
		&p.ID, &p.CaseID, &p.ClientID, &p.Order, &p.Status,
		&p.FullName, &p.IIN, &p.Email, &p.OwnerName,
		&p.VehicleInfo, &p.VehicleLocation, &p.ContactPhone,
	)
	if err != nil {
		return nil, fmt.Errorf("upsert participant: %w", err)
	}

	return p, nil
}

func (r *Repository) upsertClientParticipant(ctx context.Context, tx pgx.Tx, caseID, clientID int64, req UpsertRequest) (*Participant, error) {
	current, err := r.findParticipantByClientID(ctx, tx, caseID, clientID)
	if err != nil {
		return nil, fmt.Errorf("load current client participant: %w", err)
	}

	if current == nil {
		return r.upsertParticipantByStatus(ctx, tx, caseID, req)
	}

	previousStatus := normalizeParticipantStatus(current.Status)
	if previousStatus != "" && previousStatus != req.Status {
		target, err := r.findParticipantByStatus(ctx, tx, caseID, req.Status)
		if err != nil {
			return nil, fmt.Errorf("load target participant for swap: %w", err)
		}
		if target != nil && target.ID != current.ID {
			// Swap roles instead of overwriting the other participant.
			if err := r.swapParticipantRoles(ctx, tx, current, target, req); err != nil {
				return nil, fmt.Errorf("swap participant roles: %w", err)
			}
			return r.getParticipantByID(ctx, tx, current.ID)
		}
	}

	if err := r.updateParticipantByID(ctx, tx, current.ID, req.ClientID, req.Order, req.Status, req.FullName, req.IIN, req.Email, req.OwnerName, req.VehicleInfo, req.VehicleLocation, req.ContactPhone); err != nil {
		return nil, fmt.Errorf("update participant: %w", err)
	}

	return r.getParticipantByID(ctx, tx, current.ID)
}

func (r *Repository) swapParticipantRoles(ctx context.Context, tx pgx.Tx, current, target *Participant, req UpsertRequest) error {
	previousStatus := normalizeParticipantStatus(current.Status)
	previousOrder := resolveParticipantOrder(current.Order, previousStatus)
	tempStatus := fmt.Sprintf("__swap__%d", target.ID)

	if _, err := tx.Exec(ctx, `
		UPDATE case_participant
		SET participant_status = $2
		WHERE participant_id = $1
	`, target.ID, tempStatus); err != nil {
		return err
	}

	if err := r.updateParticipantByID(ctx, tx, current.ID, req.ClientID, req.Order, req.Status, req.FullName, req.IIN, req.Email, req.OwnerName, req.VehicleInfo, req.VehicleLocation, req.ContactPhone); err != nil {
		return err
	}

	return r.updateParticipantByID(
		ctx,
		tx,
		target.ID,
		target.ClientID,
		previousOrder,
		previousStatus,
		target.FullName,
		target.IIN,
		target.Email,
		target.OwnerName,
		target.VehicleInfo,
		target.VehicleLocation,
		target.ContactPhone,
	)
}

func (r *Repository) findParticipantByClientID(ctx context.Context, tx pgx.Tx, caseID, clientID int64) (*Participant, error) {
	return r.findParticipant(ctx, tx, `
		SELECT participant_id, case_id, client_id,
			COALESCE(participant_order, ''),
			COALESCE(participant_status, ''),
			full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone
		FROM case_participant
		WHERE case_id = $1 AND client_id = $2
		ORDER BY participant_id
		LIMIT 1
	`, caseID, clientID)
}

func (r *Repository) findParticipantByStatus(ctx context.Context, tx pgx.Tx, caseID int64, status string) (*Participant, error) {
	return r.findParticipant(ctx, tx, `
		SELECT participant_id, case_id, client_id,
			COALESCE(participant_order, ''),
			COALESCE(participant_status, ''),
			full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone
		FROM case_participant
		WHERE case_id = $1 AND participant_status = $2
		LIMIT 1
	`, caseID, status)
}

func (r *Repository) getParticipantByID(ctx context.Context, tx pgx.Tx, participantID int64) (*Participant, error) {
	return r.findParticipant(ctx, tx, `
		SELECT participant_id, case_id, client_id,
			COALESCE(participant_order, ''),
			COALESCE(participant_status, ''),
			full_name, iin, email, owner_name, vehicle_info, vehicle_location, contact_phone
		FROM case_participant
		WHERE participant_id = $1
	`, participantID)
}

func (r *Repository) findParticipant(ctx context.Context, tx pgx.Tx, query string, args ...any) (*Participant, error) {
	p := &Participant{}
	err := tx.QueryRow(ctx, query, args...).Scan(
		&p.ID, &p.CaseID, &p.ClientID, &p.Order, &p.Status,
		&p.FullName, &p.IIN, &p.Email, &p.OwnerName,
		&p.VehicleInfo, &p.VehicleLocation, &p.ContactPhone,
	)
	if err == pgx.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return p, nil
}

func (r *Repository) updateParticipantByID(
	ctx context.Context,
	tx pgx.Tx,
	participantID int64,
	clientID *int64,
	order string,
	status string,
	fullName *string,
	iin *string,
	email *string,
	ownerName *string,
	vehicleInfo *string,
	vehicleLocation *string,
	contactPhone *string,
) error {
	order = resolveParticipantOrder(order, status)
	status = normalizeParticipantStatus(status)

	_, err := tx.Exec(ctx, `
		UPDATE case_participant
		SET client_id = $2,
			participant_order = $3,
			participant_status = $4,
			full_name = $5,
			iin = $6,
			email = $7,
			owner_name = $8,
			vehicle_info = $9,
			vehicle_location = $10,
			contact_phone = $11
		WHERE participant_id = $1
	`, participantID, clientID, order, status, fullName, iin, email, ownerName, vehicleInfo, vehicleLocation, contactPhone)
	return err
}

func (r *Repository) Delete(ctx context.Context, caseID, participantID int64) error {
	tag, err := r.db.Exec(ctx,
		`DELETE FROM case_participant WHERE participant_id = $1 AND case_id = $2`,
		participantID, caseID,
	)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return fmt.Errorf("participant %d not found", participantID)
	}
	return nil
}

func preferStringPtr(primary *string, fallback string) *string {
	if primary != nil && strings.TrimSpace(*primary) != "" {
		value := strings.TrimSpace(*primary)
		return &value
	}
	if strings.TrimSpace(fallback) == "" {
		return primary
	}
	value := strings.TrimSpace(fallback)
	return &value
}

func derefString(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func firstNonEmptyValue(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return value
		}
	}
	return ""
}

func normalizeParticipantStatus(status string) string {
	return strings.ToUpper(strings.TrimSpace(status))
}

func resolveParticipantOrder(order, status string) string {
	order = strings.ToUpper(strings.TrimSpace(order))
	if order != "" {
		return order
	}
	switch normalizeParticipantStatus(status) {
	case "\u0412\u0418\u041d\u041e\u0412\u041d\u0418\u041a":
		return "\u041f\u0415\u0420\u0412\u042b\u0419"
	case "\u041f\u041e\u0422\u0415\u0420\u041f\u0415\u0412\u0428\u0418\u0419":
		return "\u0412\u0422\u041e\u0420\u041e\u0419"
	default:
		return ""
	}
}
