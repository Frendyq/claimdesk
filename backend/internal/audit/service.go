package audit

import (
	"context"
	"fmt"
)

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// Log — главная функция записи истории
func (s *Service) Log(ctx context.Context, caseID, empID int64, action Action, old, new any) {
	details := make(map[string]any)

	// Распаковка: если в 'new' прилетела мапа с инфой, разбираем её
	if m, ok := new.(map[string]any); ok {
		for k, v := range m {
			details[k] = v
		}
		if old != nil {
			details["old"] = old // Кладем "старое" в корень деталей
		}
	} else {
		// Стандартный фолбэк
		if old != nil {
			details["old"] = old
		}
		if new != nil {
			details["new"] = new
		}
	}

	err := s.repo.Insert(context.Background(), LogEntry{
		CaseID:     caseID,
		EmployeeID: empID,
		Action:     action,
		Details:    details,
	})

	if err != nil {
		fmt.Printf("ОШИБКА СОХРАНЕНИЯ ЛОГА [%s] ДЛЯ ДЕЛА %d: %v\n", action, caseID, err)
	} else {

	}
}

// FetchByCase — достаем логи для фронтенда
func (s *Service) FetchByCase(ctx context.Context, caseID int64) ([]LogEntry, error) {
	return s.repo.FetchByCase(ctx, caseID)
}
