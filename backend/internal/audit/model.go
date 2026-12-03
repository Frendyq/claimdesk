package audit

import "time"

type Action string

const (
    ActionStatusChange Action = "STATUS_CHANGE"
    ActionStageAdd     Action = "STAGE_ADD"
    ActionStageUpdate  Action = "STAGE_UPDATE"
    ActionDocUpload    Action = "DOC_UPLOAD"
    ActionDocDelete    Action = "DOC_DELETE"
    ActionCaseEdit     Action = "CASE_EDIT"
)

type LogEntry struct {
    ID           int64          `json:"log_id"`
    CaseID       int64          `json:"case_id"`
    EmployeeID   int64          `json:"employee_id"`
    EmployeeName string         `json:"employee_name"` // Для фронта, подтянем через JOIN
    Action       Action         `json:"action"`
    Details      map[string]any `json:"details"` // JSONB в базе
    CreatedAt    time.Time      `json:"created_at"`
}