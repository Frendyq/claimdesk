package cases

import (
	"context"
	"errors"
	"claimdesk/internal/audit" // ✨ Импортируем аудит
)

type Service struct {
	repo  *Repository
	audit *audit.Service
}

func NewService(repo *Repository, audit *audit.Service) *Service {
	// ИСПРАВЛЕНО: Теперь мы реально сохраняем аудит в структуру!
	return &Service{
		repo:  repo,
		audit: audit,
	}
}

// Добавил actorID (кто создал)
func (s *Service) Create(ctx context.Context, req CreateRequest, actorID int64) (*Case, error) {
	if req.CaseStatusID == 0 {
		req.CaseStatusID = 1 // new
	}

	if req.LawyerEmployeeID != nil {
		officeID, err := s.resolveLawyerOfficeID(ctx, *req.LawyerEmployeeID)
		if err == nil {
			req.OfficeID = officeID
		}
	}

	c, err := s.repo.Create(ctx, req)
	// Если создали успешно — пишем в лог
	if err == nil && actorID != 0 {
		s.audit.Log(ctx, c.ID, actorID, audit.ActionCaseEdit, nil, "Дело создано")
	}
	return c, err
}

func (s *Service) GetByID(ctx context.Context, id int64) (*Case, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *Service) GetByIDForClient(ctx context.Context, id int64, clientID int64) (*Case, error) {
	c, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if c.ClientID == nil || *c.ClientID != clientID {
		return nil, errors.New("forbidden")
	}
	return c, nil
}

func (s *Service) List(ctx context.Context, f ListFilter) ([]*Case, int, error) {
	return s.repo.List(ctx, f)
}

func (s *Service) Update(ctx context.Context, id int64, req UpdateRequest, actorID int64) (*Case, error) {
	// 1. Берем "как было"
	old, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// 2. Делаем апдейт в базе
	updated, err := s.repo.Update(ctx, id, req)
	if err != nil {
		return nil, err
	}

	// 3. Если есть кому отвечать за содеянное — логируем!
	if actorID != 0 {
		// --- ВСПОМОГАТЕЛЬНЫЙ ЛОГГЕР ---
		logChange := func(info string, oldVal, newVal any) {
			s.audit.Log(ctx, id, actorID, audit.ActionCaseEdit, oldVal, map[string]any{
				"info": info,
				"new":  newVal,
			})
		}

		// --- 1. ТЕКСТОВЫЕ ПОЛЯ ---
		if req.CaseNumber != nil && (old.CaseNumber == nil || *old.CaseNumber != *req.CaseNumber) {
			logChange("Номер дела", getVal(old.CaseNumber), *req.CaseNumber)
		}
		if req.District != nil && (old.District == nil || *old.District != *req.District) {
			logChange("Район", getVal(old.District), *req.District)
		}
		if req.CaseType != nil && (old.CaseType == nil || *old.CaseType != *req.CaseType) {
			logChange("Тип дела", getVal(old.CaseType), *req.CaseType)
		}
		if req.AccidentLocation != nil && (old.AccidentLocation == nil || *old.AccidentLocation != *req.AccidentLocation) {
			logChange("Адрес ДТП", getVal(old.AccidentLocation), *req.AccidentLocation)
		}
		if req.GaiInfo != nil && (old.GaiInfo == nil || *old.GaiInfo != *req.GaiInfo) {
			logChange("Инфо ГАИ", getVal(old.GaiInfo), *req.GaiInfo)
		}
		if req.GeneralInfo != nil && (old.GeneralInfo == nil || *old.GeneralInfo != *req.GeneralInfo) {
			logChange("Общая информация", getVal(old.GeneralInfo), *req.GeneralInfo)
		}
		if req.Description != nil && (old.Description == nil || *old.Description != *req.Description) {
			logChange("Описание", truncate(getVal(old.Description), 30), truncate(*req.Description, 30))
		}

		// --- 2. ЦИФРОВЫЕ ПОЛЯ (Процент) ---
		if req.ServicePercentage != nil && (old.ServicePercentage == nil || *old.ServicePercentage != *req.ServicePercentage) {
			logChange("Процент услуг", old.ServicePercentage, *req.ServicePercentage)
		}

		// --- 3. ДАТА (С защитой от часовых поясов) ---
		if req.AccidentDatetime != nil {
			const layout = "02.01.2006 15:04"

			isChanged := true
			oldTimeStr := "—"

			if old.AccidentDatetime != nil {
				// Функция Equal сравнивает саму суть времени, игнорируя часовые пояса!
				if old.AccidentDatetime.Equal(*req.AccidentDatetime) {
					isChanged = false
				}
				// Приводим время к локальному для красивого отображения в логе
				oldTimeStr = old.AccidentDatetime.Local().Format(layout)
			}

			if isChanged {
				// Новое время тоже приводим к локальному, чтобы не было сдвигов на 6 часов
				newTimeStr := req.AccidentDatetime.Local().Format(layout)
				logChange("Дата/время ДТП", oldTimeStr, newTimeStr)
			}
		}

		// --- 4. СТРАХОВАЯ КОМПАНИЯ (С подтягиванием имени) ---
		if req.InsuranceCompanyID != nil && (old.InsuranceCompanyID == nil || *old.InsuranceCompanyID != *req.InsuranceCompanyID) {
			var oldName, newName string
			if old.InsuranceCompanyID != nil {
				_ = s.repo.db.QueryRow(ctx, "SELECT name FROM insurance_company WHERE insurance_company_id = $1", *old.InsuranceCompanyID).Scan(&oldName)
			}
			_ = s.repo.db.QueryRow(ctx, "SELECT name FROM insurance_company WHERE insurance_company_id = $1", *req.InsuranceCompanyID).Scan(&newName)

			if oldName == "" {
				oldName = "Не указана"
			}
			logChange("Страховая компания", oldName, newName)
		}

		// --- 5. КЛИЕНТ (С подтягиванием имени) ---
		if req.ClientID != nil && (old.ClientID == nil || *old.ClientID != *req.ClientID) {
			var oldC, newC string
			if old.ClientID != nil {
				_ = s.repo.db.QueryRow(ctx, "SELECT full_name FROM client WHERE client_id = $1", *old.ClientID).Scan(&oldC)
			}
			_ = s.repo.db.QueryRow(ctx, "SELECT full_name FROM client WHERE client_id = $1", *req.ClientID).Scan(&newC)

			if oldC == "" {
				oldC = "Не выбран"
			}
			logChange("Клиент", oldC, newC)
		}
	}

	return updated, nil
}

func getVal(s *string) string {
	if s == nil || *s == "" {
		return "—"
	}
	return *s
}

func truncate(s string, n int) string {
	runes := []rune(s)

	if len(runes) <= n {
		return s
	}

	return string(runes[:n]) + "..."
}

func (s *Service) UpdateStatus(ctx context.Context, id int64, statusID int64, actorID int64) error {
	return s.UpdateStatusWithAccess(ctx, id, statusID, actorID, true)
}

func (s *Service) UpdateStatusWithAccess(ctx context.Context, id int64, statusID int64, actorID int64, canArchive bool) error {
	// 1. Узнаем, какой статус был ДО обновления
	var oldStatusID int64
	var oldStatusName string
	err := s.repo.db.QueryRow(ctx, `
		SELECT c.case_status_id, cs.name
		FROM cases c 
		JOIN case_status cs ON c.case_status_id = cs.case_status_id 
		WHERE c.case_id = $1`, id).Scan(&oldStatusID, &oldStatusName)
	if err != nil {
		return err
	}

	if err := validateCaseStatusTransition(oldStatusID, statusID, canArchive); err != nil {
		return err
	}

	// 2. Узнаем, как называется НОВЫЙ статус
	var newStatusName string
	err = s.repo.db.QueryRow(ctx, "SELECT name FROM case_status WHERE case_status_id = $1", statusID).Scan(&newStatusName)
	if err != nil {
		return ErrUnknownCaseStatus
	}

	// 3. Делаем реальный апдейт в базе
	err = s.repo.UpdateStatus(ctx, id, statusID)

	// 4. Логируем красивые названия
	if err == nil && actorID != 0 {
		s.audit.Log(ctx, id, actorID, audit.ActionStatusChange, oldStatusName, newStatusName)
	}

	return err
}

// Добавил actorID (кто назначил юриста)
func (s *Service) Assign(ctx context.Context, id int64, lawyerID int64, actorID int64) error {
    if lawyerID == 0 {
        return errors.New("lawyer_employee_id is required")
    }

    // 1. УЗНАЕМ СТАРУЮ ИНФУ
    var oldLawyerName string
    qOld := `
        SELECT COALESCE(e.full_name, 'Не назначен') 
        FROM cases c 
        LEFT JOIN employee e ON c.lawyer_employee_id = e.employee_id -- 🔥 ВОТ ОН, ФИКС ВЕКА!
        WHERE c.case_id = $1`
        
    errOld := s.repo.db.QueryRow(ctx, qOld, id).Scan(&oldLawyerName)
    
    if errOld != nil || oldLawyerName == "" {
        oldLawyerName = "Не назначен"
    }

    // 2. УЗНАЕМ НОВУЮ ИНФУ 
    var newLawyerName string
    _ = s.repo.db.QueryRow(ctx, "SELECT full_name FROM employee WHERE employee_id = $1", lawyerID).Scan(&newLawyerName)

    // 3. СОХРАНЯЕМ
    officeID, err := s.resolveLawyerOfficeID(ctx, lawyerID)
    if err != nil {
        return err
    }
    err = s.repo.Assign(ctx, id, lawyerID, officeID)

    // 4. ЛОГИРУЕМ
    if err == nil && actorID != 0 {
        s.audit.Log(ctx, id, actorID, audit.ActionCaseEdit, oldLawyerName, map[string]any{
            "new":  newLawyerName,
            "info": "СМЕНА ЮРИСТА",
        })
    }

    return err
}

// Метод для получения истории логов для фронтенда
func (s *Service) Delete(ctx context.Context, id int64) error {
	c, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if c.CaseStatusID != archivedCaseStatusID {
		return errors.New("case must be archived before deletion")
	}
	return s.repo.Delete(ctx, id)
}

func (s *Service) resolveLawyerOfficeID(ctx context.Context, lawyerID int64) (*int64, error) {
	if lawyerID == 0 {
		return nil, nil
	}

	var officeID int64
	if err := s.repo.db.QueryRow(ctx,
		"SELECT COALESCE(office_id, 0) FROM employee WHERE employee_id = $1",
		lawyerID,
	).Scan(&officeID); err != nil {
		return nil, err
	}

	if officeID == 0 {
		return nil, nil
	}
	return &officeID, nil
}

func (s *Service) GetLogs(ctx context.Context, id int64) ([]audit.LogEntry, error) {
	return s.audit.FetchByCase(ctx, id)
}
