package stages

import "time"

type Stage struct {
	ID        int64  `json:"stage_id"`
	SortOrder int    `json:"sort_order"`
	Name      string `json:"name"`
	Code      string `json:"code"`
}

type StageUpdate struct {
	ID        int64      `json:"update_id"`
	CaseID    int64      `json:"case_id"`
	StageID   int64      `json:"stage_id"`
	StageName *string    `json:"stage_name,omitempty"`
	EventDate *time.Time `json:"event_date"`
	Note      *string    `json:"note"`
	CreatedBy *int64     `json:"created_by"`
	CreatedAt time.Time  `json:"created_at"`
}

type AddStageRequest struct {
	StageID   int64      `json:"stage_id"`
	EventDate *time.Time `json:"event_date"`
	Note      *string    `json:"note"`
}
