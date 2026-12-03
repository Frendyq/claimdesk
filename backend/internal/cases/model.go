package cases

import "time"

type Case struct {
	ID                 int64      `json:"case_id"`
	CaseNumber         *string    `json:"case_number"`
	ServicePercentage  *float64   `json:"service_percentage"`
	District           *string    `json:"district"`
	CaseType           *string    `json:"case_type"`
	AccidentLocation   *string    `json:"accident_location"`
	AccidentDatetime   *time.Time `json:"accident_datetime"`
	ClientID           *int64     `json:"client_id"`
	CaseStatusID       int64      `json:"case_status_id"`
	LawyerEmployeeID   *int64     `json:"lawyer_employee_id"`
	OfficeID           *int64     `json:"office_id"`
	OfficeName 			string  	`json:"office_name"`
	InsuranceCompanyID *int64     `json:"insurance_company_id"`
	GaiInfo            *string    `json:"gai_info"`
	GeneralInfo        *string    `json:"general_info"`
	Description        *string    `json:"description"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}

type CreateRequest struct {
	CaseNumber         *string    `json:"case_number"`
	ServicePercentage  *float64   `json:"service_percentage"`
	District           *string    `json:"district"`
	CaseType           *string    `json:"case_type"`
	AccidentLocation   *string    `json:"accident_location"`
	AccidentDatetime   *time.Time `json:"accident_datetime"`
	ClientID           *int64     `json:"client_id"`
	CaseStatusID       int64      `json:"case_status_id"`
	LawyerEmployeeID   *int64     `json:"lawyer_employee_id"`
	OfficeID           *int64     `json:"office_id"`
	InsuranceCompanyID *int64     `json:"insurance_company_id"`
	GaiInfo            *string    `json:"gai_info"`
	GeneralInfo        *string    `json:"general_info"`
	Description        *string    `json:"description"`
}

type UpdateRequest struct {
	CaseNumber         *string    `json:"case_number"`
	ServicePercentage  *float64   `json:"service_percentage"`
	District           *string    `json:"district"`
	CaseType           *string    `json:"case_type"`
	AccidentLocation   *string    `json:"accident_location"`
	AccidentDatetime   *time.Time `json:"accident_datetime"`
	InsuranceCompanyID *int64     `json:"insurance_company_id"`
	GaiInfo            *string    `json:"gai_info"`
	GeneralInfo        *string    `json:"general_info"`
	Description        *string    `json:"description"`
	ClientID           *int64   `json:"client_id"`
}

type UpdateStatusRequest struct {
	StatusID int64 `json:"case_status_id"`
}

type AssignRequest struct {
	LawyerEmployeeID int64 `json:"lawyer_employee_id"`
}

type ListFilter struct {
	StatusID         *int64
	LawyerEmployeeID *int64
	ClientID         *int64
	Search           string
	ClientPhone      string
	Page             int
	Limit            int
	InsuranceID        *int64 
    StageID            *int64
    ExcludeArchived    bool
	StartDate string 
    EndDate   string
}

type ListResponse struct {
	Data  []*Case `json:"data"`
	Total int     `json:"total"`
}
