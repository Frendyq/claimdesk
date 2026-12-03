package participants

type Participant struct {
	ID              int64   `json:"participant_id"`
	CaseID          int64   `json:"case_id"`
	ClientID        *int64  `json:"client_id,omitempty"`
	Order           string  `json:"participant_order"`  // ПЕРВЫЙ / ВТОРОЙ
	Status          string  `json:"participant_status"` // ВИНОВНИК / ПОТЕРПЕВШИЙ
	FullName        *string `json:"full_name"`
	IIN             *string `json:"iin"`
	Email           *string `json:"email"`
	OwnerName       *string `json:"owner_name"`
	VehicleInfo     *string `json:"vehicle_info"`
	VehicleLocation *string `json:"vehicle_location"`
	ContactPhone    *string `json:"contact_phone"`
}

type UpsertRequest struct {
	Order           string  `json:"participant_order"`
	Status          string  `json:"participant_status"`
	ClientID        *int64  `json:"client_id,omitempty"`
	FullName        *string `json:"full_name"`
	IIN             *string `json:"iin"`
	Email           *string `json:"email"`
	OwnerName       *string `json:"owner_name"`
	VehicleInfo     *string `json:"vehicle_info"`
	VehicleLocation *string `json:"vehicle_location"`
	ContactPhone    *string `json:"contact_phone"`
}
