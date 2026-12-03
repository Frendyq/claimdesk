package applications

import "time"

type Status string

const (
	StatusNew       Status = "new"
	StatusReviewing Status = "reviewing"
	StatusAccepted  Status = "accepted"
	StatusRejected  Status = "rejected"
)

type Application struct {
	ID          int64     `json:"application_id"`
	FullName    string    `json:"full_name"`
	Phone       string    `json:"phone"`
	Description string    `json:"description"`
	Status      Status    `json:"status"`
	ReviewedBy  *int64    `json:"reviewed_by,omitempty"`
	CaseID      *int64    `json:"case_id,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type CreateRequest struct {
	FullName    string `json:"full_name"`
	Phone       string `json:"phone"`
	Description string `json:"description"`
}

type UpdateStatusRequest struct {
	Status Status `json:"status"`
}

type ListFilter struct {
	Status Status
	Search string
	Page   int
	Limit  int
}
