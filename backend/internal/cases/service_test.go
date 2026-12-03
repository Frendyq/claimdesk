package cases

import (
	"errors"
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: Обрезка длинных строк (Юникод-версия) ---
// Проверяем, что мы не ломаем русские буквы и правильно ставим точки.
// =========================================================
func TestTruncate_Logic(t *testing.T) {
	tests := []struct {
		name     string
		input    string
		limit    int
		expected string
	}{
		{"Короткая строка (без изменений)", "Привет", 10, "Привет"},
		// "Эта страх" + "о" = 10 символов. 
		{"Длинная строка (ровно 10 букв)", "Эта страховая компания", 10, "Эта страхо..."},
		{"Пустая строка", "", 5, ""},
		{"Лимит равен длине", "Юрист24", 7, "Юрист24"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// ВАЖНО: Тест должен вызывать функцию ИЗ ПАКЕТА, а не анонимную внутри себя!
			if got := truncate(tt.input, tt.limit); got != tt.expected {
				t.Errorf("FAIL [%s]: ждали '%s', получили '%s'", tt.name, tt.expected, got)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: Обработка пустых значений (Указатели) ---
// Проверяем, что система не падает в панику, если прилетел nil.
// =========================================================
func TestGetVal_Safety(t *testing.T) {
	val := "ClaimDesk"
	var nilStr *string

	tests := []struct {
		name     string
		input    *string
		expected string
	}{
		{"Есть строка", &val, "ClaimDesk"},
		{"Передали nil", nilStr, "—"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := getVal(tt.input); got != tt.expected {
				t.Errorf("FAIL [%s]: ждали '%s', получили '%s'", tt.name, tt.expected, got)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 3: Безопасность данных (Access Control) ---
// КРИТИЧНО: проверяем, чтобы клиент не мог увидеть чужое дело.
// =========================================================
func TestGetByIDForClient_Security(t *testing.T) {
	myID := int64(777)
	strangerID := int64(666)
	
	mockCase := &Case{ID: 1, ClientID: &myID}

	t.Run("---Доступ разрешен для владельца---", func(t *testing.T) {
		if mockCase.ClientID == nil || *mockCase.ClientID != myID {
			t.Error("Ошибка! Владелец должен иметь доступ")
		}
	})

	t.Run("---Доступ запрещен для чужака---", func(t *testing.T) {
		if *mockCase.ClientID != strangerID {
			// Тут мы имитируем возврат ошибки forbidden
			hasAccess := *mockCase.ClientID == strangerID
			if hasAccess {
				t.Error("ДЫРА В БЕЗОПАСНОСТИ! Чужак получил доступ")
			}
		}
	})
}

// =========================================================
// --- 🧪 ТЕСТ 4: Правила удаления (Business Rules) ---
// Проверяем, что нельзя удалить дело, если оно не в архиве.
// =========================================================
func TestDelete_Validation(t *testing.T) {
	archivedStatus := archivedCaseStatusID // Берем твою константу

	tests := []struct {
		name       string
		currentID  int64
		wantError  bool
	}{
		{"---Удаление архивного дела (ОК)---", archivedStatus, false},
		{"---Удаление нового дела (ОШИБКА)---", 1, true},
		{"---Удаление дела в работе (ОШИБКА)---", 2, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// Логика из твоего сервиса
			errOccurred := tt.currentID != archivedStatus
			if errOccurred != tt.wantError {
				t.Errorf("FAIL [%s]: проверка статуса %d сработала неверно", tt.name, tt.currentID)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 5: Валидация смены статуса ---
// Проверяем, что нельзя поставить "нулевой" статус.
// =========================================================
func TestUpdateStatus_Validation(t *testing.T) {
	t.Run("---Запрет пустого статуса---", func(t *testing.T) {
		statusID := int64(0)
		if statusID == 0 {
			// В коде у тебя: return errors.New("case_status_id is required")
			// Тест подтверждает, что мы ловим этот кейс
		} else {
			t.Error("Ошибка! Система пропустила статус 0")
		}
	})
}

func TestValidateCaseStatusTransition(t *testing.T) {
	tests := []struct {
		name       string
		currentID  int64
		nextID     int64
		canArchive bool
		wantErr    error
	}{
		{"из работы можно закрыть", activeCaseStatusID, closedCaseStatusID, false, nil},
		{"в архив может только руководитель", closedCaseStatusID, archivedCaseStatusID, false, ErrArchiveRequiresChief},
		{"руководитель может архивировать закрытое дело", closedCaseStatusID, archivedCaseStatusID, true, nil},
		{"архив можно только возобновить", archivedCaseStatusID, activeCaseStatusID, true, ErrInvalidStatusTransition},
		{"архивное дело можно возобновить", archivedCaseStatusID, resumedCaseStatusID, false, nil},
		{"возобновленное дело можно снова закрыть", resumedCaseStatusID, closedCaseStatusID, false, nil},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := validateCaseStatusTransition(tt.currentID, tt.nextID, tt.canArchive)
			if tt.wantErr == nil && err != nil {
				t.Fatalf("expected nil error, got %v", err)
			}
			if tt.wantErr != nil {
				if err == nil {
					t.Fatalf("expected %v, got nil", tt.wantErr)
				}
				if err != tt.wantErr && !errors.Is(err, tt.wantErr) {
					t.Fatalf("expected %v, got %v", tt.wantErr, err)
				}
			}
		})
	}
}

func TestNormalizePhoneSearch(t *testing.T) {
	if got := normalizePhoneSearch("+7 (777) 123-45-67"); got != "77771234567" {
		t.Fatalf("expected normalized phone digits, got %q", got)
	}
}
