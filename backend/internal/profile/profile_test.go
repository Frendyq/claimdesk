package profile

import (
	"testing"
)

// =========================================================
// --- 🧪 ТЕСТ 1: Кто ты, воин? (DetermineProfileType) ---
// Проверяем, правильно ли мы делим мир на элиту (сотрудников)
// и обычных смертных (клиентов).
// =========================================================
func TestDetermineProfileType(t *testing.T) {
	tests := []struct {
		name  string
		roles []string
		want  ProfileType
	}{
		{"Админ - это элита", []string{"admin"}, ProfileEmployee},
		{"Юрист в деле", []string{"lawyer"}, ProfileEmployee},
		{"Просто мимо проходил", []string{"guest", "user"}, ProfileClient},
		{"Пустые роли - точно клиент", []string{}, ProfileClient},
		{"Смешанные роли (есть админ)", []string{"user", "admin"}, ProfileEmployee},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := DetermineProfileType(tt.roles); got != tt.want {
				t.Errorf("FAIL [%s]: ждали %v, получили %v", tt.name, tt.want, got)
			}
		})
	}
}

// =========================================================
// --- 🧪 ТЕСТ 2: Битва за Трон (pickEmployeeRole) ---
// Проверяем приоритеты. Если юзер и админ, и юрист, 
// он должен стать админом в нашей базе.
// =========================================================
func TestPickEmployeeRole(t *testing.T) {
	roles := []string{"lawyer", "admin", "consultant"}
	expected := "admin" // Потому что в order он выше lawyer

	got := pickEmployeeRole(roles)
	if got != expected {
		t.Errorf("🚨 ОШИБКА: Админ не получил свои права! Ждали %s, получили %s", expected, got)
	}
}

// =========================================================
// --- 🧪 ТЕСТ 3: Как тебя называть? (displayName) ---
// Проверяем логику формирования имени для профиля.
// =========================================================
func TestDisplayName(t *testing.T) {
	c1 := Claims{FullName: "Илон Маск", Username: "elon"}
	if displayName(c1) != "Илон Маск" { t.Error("Должно быть полное имя") }

	c2 := Claims{Username: "x_ae_a_12"}
	if displayName(c2) != "x_ae_a_12" { t.Error("Должен быть юзернейм, если нет ФИО") }

	c3 := Claims{}
	if displayName(c3) != "Пользователь" { t.Error("Должен быть дефолт") }
}