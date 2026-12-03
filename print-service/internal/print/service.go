package print

import (
	"bytes"
	"context"
	"encoding/base64"
	"fmt"
	"html/template"
	"time"

	"github.com/chromedp/cdproto/page"
	"github.com/chromedp/chromedp"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	companySenderShort    = "Юридическая компания"
	companySenderFull     = "ТОО «Юридическая компания»"
	companyAddress        = "г. Алматы, ул. Примерная, 1"
	companyPhone          = "+7 700 000 00 00"
	companyDirectorIn     = "Генерального директора Иванова И.И."
	companyDirectorSign   = "Иванов И.И."
	companyStampImagePath = ""
)

type Service struct {
	db        *pgxpool.Pool
	templates *template.Template
}

func NewService(db *pgxpool.Pool) (*Service, error) {
	tmpl, err := template.ParseFS(templatesFS, "templates/*.html")
	if err != nil {
		return nil, fmt.Errorf("print: parse templates: %w", err)
	}
	return &Service{db: db, templates: tmpl}, nil
}

func (s *Service) GeneratePDF(ctx context.Context, caseID int64, templateName string) ([]byte, error) {
	data, err := s.buildData(ctx, caseID)
	if err != nil {
		return nil, fmt.Errorf("print: build data: %w", err)
	}

	var htmlBuf bytes.Buffer
	if err := s.templates.ExecuteTemplate(&htmlBuf, templateName, data); err != nil {
		return nil, fmt.Errorf("print: execute template %q: %w", templateName, err)
	}

	return htmlToPDF(ctx, htmlBuf.String())
}

func (s *Service) buildData(ctx context.Context, caseID int64) (*TemplateData, error) {
	const caseQ = `
		SELECT
			COALESCE(c.case_number, ''),
			c.accident_datetime,
			COALESCE(c.accident_location, ''),
			COALESCE(c.general_info, ''),
			COALESCE(cl.full_name, ''),
			COALESCE(cl.phone, ''),
			COALESCE(ic.name, '')
		FROM cases c
		LEFT JOIN client            cl ON c.client_id            = cl.client_id
		LEFT JOIN insurance_company ic ON c.insurance_company_id = ic.insurance_company_id
		WHERE c.case_id = $1
	`

	var (
		caseNumber    string
		accidentDT    *time.Time
		accidentLoc   string
		generalInfo   string
		clientName    string
		clientPhone   string
		insuranceName string
	)

	err := s.db.QueryRow(ctx, caseQ, caseID).Scan(
		&caseNumber, &accidentDT, &accidentLoc, &generalInfo,
		&clientName, &clientPhone, &insuranceName,
	)
	if err != nil {
		return nil, fmt.Errorf("query case %d: %w", caseID, err)
	}

	const partQ = `
		SELECT
			COALESCE(participant_status, ''),
			COALESCE(full_name, ''),
			COALESCE(owner_name, ''),
			COALESCE(vehicle_info, ''),
			COALESCE(vehicle_location, ''),
			COALESCE(contact_phone, '')
		FROM case_participant
		WHERE case_id = $1
	`

	rows, err := s.db.Query(ctx, partQ, caseID)
	if err != nil {
		return nil, fmt.Errorf("query participants: %w", err)
	}
	defer rows.Close()

	var guilty, victim participant
	for rows.Next() {
		var p participant
		if scanErr := rows.Scan(
			&p.Status, &p.FullName, &p.OwnerName,
			&p.VehicleInfo, &p.VehicleLocation, &p.ContactPhone,
		); scanErr != nil {
			continue
		}
		switch p.Status {
		case "ВИНОВНИК":
			guilty = p
		case "ПОТЕРПЕВШИЙ":
			victim = p
		}
	}

	now := time.Now()
	outgoingDay := fmt.Sprintf("%02d", now.Day())
	outgoingMonth := fmt.Sprintf("%02d", int(now.Month()))
	outgoingYear := fmt.Sprintf("%02d", now.Year()%100)

	accidentDate := "—"
	if accidentDT != nil {
		accidentDate = accidentDT.Format("02.01.2006")
	}

	return &TemplateData{
		SenderCompanyShort:    companySenderShort,
		SenderCompany:         companySenderFull,
		SenderAddress:         companyAddress,
		SenderPhone:           companyPhone,
		DirectorName:          companyDirectorIn,
		DirectorSignatureName: companyDirectorSign,
		StampImagePath:        companyStampImagePath,

		OutgoingNumber: caseNumber,
		OutgoingDay:    outgoingDay,
		OutgoingMonth:  outgoingMonth,
		OutgoingYear:   outgoingYear,

		InsuranceCompany: insuranceName,
		ClientFullName:   clientName,
		ContactPhone:     victim.ContactPhone,

		AccidentDate:    accidentDate,
		AccidentAddress: accidentLoc,

		GuiltyDriverName:  guilty.FullName,
		GuiltyVehicle:     guilty.VehicleInfo,
		GuiltyPlateNumber: guilty.VehicleLocation,

		VictimDriverName:  victim.FullName,
		VictimVehicle:     victim.VehicleInfo,
		VictimPlateNumber: victim.VehicleLocation,

		DamagedProperty:      victim.VehicleInfo,
		DamagedPropertyPlate: victim.VehicleLocation,
		PropertyOwnerName:    victim.OwnerName,

		InspectionAddress: generalInfo,
	}, nil
}

func htmlToPDF(ctx context.Context, htmlContent string) ([]byte, error) {
	opts := append(chromedp.DefaultExecAllocatorOptions[:],
		chromedp.ExecPath("/headless-shell/headless-shell"),
		chromedp.Flag("no-sandbox", true),
		chromedp.Flag("disable-gpu", true),
		chromedp.Flag("disable-dev-shm-usage", true),
		chromedp.Flag("disable-setuid-sandbox", true),
		chromedp.Flag("headless", true),
		chromedp.Flag("disable-extensions", true),
	)

	allocCtx, cancelAlloc := chromedp.NewExecAllocator(ctx, opts...)
	defer cancelAlloc()

	chromaCtx, cancelChroma := chromedp.NewContext(allocCtx)
	defer cancelChroma()

	timeoutCtx, cancelTimeout := context.WithTimeout(chromaCtx, 30*time.Second)
	defer cancelTimeout()

	encoded := "data:text/html;base64," + base64.StdEncoding.EncodeToString([]byte(htmlContent))

	var pdfBuf []byte
	if err := chromedp.Run(timeoutCtx,
		chromedp.Navigate(encoded),
		chromedp.Sleep(1*time.Second),
		chromedp.ActionFunc(func(ctx context.Context) error {
			var err error
			pdfBuf, _, err = page.PrintToPDF().
				WithPaperWidth(8.27).
				WithPaperHeight(11.69).
				WithPrintBackground(true).
				WithMarginTop(0.79).
				WithMarginBottom(0.79).
				WithMarginLeft(0.79).
				WithMarginRight(0.79).
				Do(ctx)
			return err
		}),
	); err != nil {
		return nil, fmt.Errorf("chromedp pdf: %w", err)
	}

	return pdfBuf, nil
}
