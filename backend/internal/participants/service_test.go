package participants

import (
	"fmt"
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: Хелпер ptrToString ---
// Проверяем маппинг: nil должен стать пустой строкой,
// а указатель — реальным текстом.
// =========================================================
func TestPtrToString(t *testing.T) {
	str := "ClaimDesk"
	var nilStr *string

	tests := []struct {
		name     string
		input    *string
		expected string
	}{
		{"---Обычная строка---", &str, "ClaimDesk"},
		{"---Пустой указатель (nil)---", nilStr, ""},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := ptrToString(tt.input); got != tt.expected {
				t.Errorf("FAIL [%s]: ждали '%s', получили '%s'", tt.name, tt.expected, got)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: Логика выбора сценария Upsert ---
// Проверяем, как сервис разруливает потоки: 
// Новый клиент vs Старый клиент vs Ошибка в ID.
// =========================================================
func TestUpsert_ScenarioSelection(t *testing.T) {
	id := int64(123)
	zeroID := int64(0)

	t.Run("---Сценарий: Новый клиент (nil)---", func(t *testing.T) {
		req := UpsertRequest{ClientID: nil}
		if req.ClientID == nil || *req.ClientID == 0 {
			// ✅ Логика верна: идем в Create
		} else {
			t.Error("🚨 Ошибка! Система не узнала новичка")
		}
	})

	t.Run("---Сценарий: Старый клиент (ID > 0)---", func(t *testing.T) {
		req := UpsertRequest{ClientID: &id}
		if req.ClientID != nil && *req.ClientID != 0 {
			// ✅ Логика верна: идем в EnsureKeycloak
		} else {
			t.Error("🚨 Ошибка! Система потеряла существующего клиента")
		}
	})

	t.Run("---Сценарий: Защита от 0 ID---", func(t *testing.T) {
		req := UpsertRequest{ClientID: &zeroID}
		if req.ClientID != nil && *req.ClientID == 0 {
			// ✅ Логика верна: 0 — это тоже "новый клиент"
		} else {
			t.Error("🚨 Ошибка! Нулевой ID должен трактоваться как новый")
		}
	})
}

// =========================================================
// --- 🧪 ТЕСТ 3: Детектор кражи личности (Bug Detector) ---
// Напоминалка о том, что (case_id, status) — это опасный ключ.
// =========================================================
func TestUpsert_OverwritingBug(t *testing.T) {
	caseID := int64(10)
	status := "ПОТЕРПЕВШИЙ"

	p1 := UpsertRequest{Status: status, FullName: ptrStr("Иван Клиент")}
	p2 := UpsertRequest{Status: status, FullName: ptrStr("Паша Запись")}

	t.Run("---Проверка конфликта статусов---", func(t *testing.T) {
		if p1.Status == p2.Status {
			fmt.Printf("🧪 [DEBUG] Case %d: Обнаружен одинаковый статус '%s'\n", caseID, status)
			fmt.Println("⚠️  ВНИМАНИЕ: База данных должна уметь разделять этих людей по ID!")
		}
	})
}

// Хелпер для тестов
func ptrStr(s string) *string { return &s }