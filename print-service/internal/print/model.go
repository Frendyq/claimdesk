package print

// TemplateData — все поля, которые доступны в HTML-шаблонах
type TemplateData struct {
	// ── Реквизиты отправителя (константы компании) ──────────────────────
	SenderCompanyShort    string // "Юридическая компания"
	SenderCompany         string // "ТОО «Юридическая компания»"
	SenderAddress         string
	SenderPhone           string
	DirectorName          string // "в лице Иванова И.И."
	DirectorSignatureName string // "Иванов И.И."
	StampImagePath        string // путь к PNG-печати (пустой = без печати)

	// ── Исходящий номер / дата документа ────────────────────────────────
	OutgoingNumber string // = case_number
	OutgoingDay    string // текущий день  "05"
	OutgoingMonth  string // текущий месяц "04"
	OutgoingYear   string // последние 2 цифры года "26"

	// ── Стороны ──────────────────────────────────────────────────────────
	InsuranceCompany string // из таблицы insurance_company
	ClientFullName   string // из таблицы client
	ContactPhone     string // телефон потерпевшего

	// ── Данные о ДТП ─────────────────────────────────────────────────────
	AccidentDate    string // accident_datetime → "02.01.2006"
	AccidentAddress string // accident_location

	// ── Виновник (ВИНОВНИК из case_participant) ───────────────────────────
	GuiltyDriverName  string // full_name
	GuiltyVehicle     string // vehicle_info  ("Toyota Camry 2020")
	GuiltyPlateNumber string // vehicle_location (хранит гос. номер)

	// ── Потерпевший (ПОТЕРПЕВШИЙ из case_participant) ─────────────────────
	VictimDriverName  string // full_name
	VictimVehicle     string // vehicle_info
	VictimPlateNumber string // vehicle_location

	// ── Повреждённое имущество ────────────────────────────────────────────
	DamagedProperty      string // vehicle_info потерпевшего
	DamagedPropertyPlate string // vehicle_location потерпевшего
	PropertyOwnerName    string // owner_name потерпевшего

	// ── Только для второго шаблона ───────────────────────────────────────
	InspectionAddress string // general_info дела
}

// participant — вспомогательная структура для сканирования из БД
type participant struct {
	Status          string
	FullName        string
	OwnerName       string
	VehicleInfo     string
	VehicleLocation string
	ContactPhone    string
}
