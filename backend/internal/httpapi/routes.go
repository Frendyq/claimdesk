package httpapi

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	httpSwagger "github.com/swaggo/http-swagger/v2"

	"claimdesk/internal/analytics"
	"claimdesk/internal/applications"
	"claimdesk/internal/audit"
	"claimdesk/internal/auth"
	"claimdesk/internal/cases"
	"claimdesk/internal/clientportal"
	"claimdesk/internal/clients"
	"claimdesk/internal/config"
	"claimdesk/internal/documents"
	"claimdesk/internal/employees"
	"claimdesk/internal/metrics"
	"claimdesk/internal/office"
	"claimdesk/internal/participants"
	printdoc "claimdesk/internal/print"
	"claimdesk/internal/stages"

	_ "claimdesk/docs"
)

func Routes(am *auth.AuthMiddleware, pool *pgxpool.Pool, cfg config.Config) http.Handler {
	r := chi.NewRouter()

	// 1. Сначала наш "шпион" для метрик
	r.Use(metrics.PrometheusMiddleware)

	// сжатие ответов для экономии трафика
	r.Use(middleware.Compress(5))

	// 2. Потом CORS
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{"http://localhost:5173"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// 3. Ручка для Прометея
	r.Group(func(r chi.Router) {
		r.Use(middleware.BasicAuth("claimdesk-metrics", map[string]string{
			"admin": "passpass",
		}))
		r.Handle("/metrics", promhttp.Handler())
	})

	// ──  ГЛОБАЛЬНАЯ ИНИЦИАЛИЗАЦИЯ СЕРВИСОВ  ───────────────

	staffOnly := auth.RequireAnyRole("chief", "lawyer", "consultant", "admin")

	//  Clients (Самый главный сервис с доступом к Keycloak)
	clientRepo := clients.NewRepository(pool)
	clientSvc := clients.NewService(clientRepo, clients.KeycloakConfig{
		URL:    cfg.KeycloakURL,
		Realm:  cfg.Realm,
		Client: "backend-admin",
		Secret: cfg.KeycloakAdminSecret,
	})
	clientH := clients.NewHandler(clientSvc)

	// Employees (Новый блок для стаффа)
	empRepo := employees.NewRepository(pool)
	empSvc := employees.NewService(empRepo, employees.KeycloakConfig{
		URL:    cfg.KeycloakURL,
		Realm:  cfg.Realm,
		Client: "backend-admin",
		Secret: cfg.KeycloakAdminSecret,
	})
	empH := employees.NewHandler(empSvc)

	//  Participants (Связан с клиентами)
	partRepo := participants.NewRepository(pool)
	partSvc := participants.NewService(partRepo, clientSvc)
	partH := participants.NewHandler(partSvc)

	// Audit (Нужен для дел и стадий)
	auditRepo := audit.NewRepository(pool)
	auditSvc := audit.NewService(auditRepo)

	// Documents
	docRepo := documents.NewRepository(pool)
	docSvc, err := documents.NewService(
		docRepo,
		auditSvc,
		cfg.S3Endpoint,
		cfg.S3Region,
		cfg.S3Bucket,
		cfg.S3AccessKey,
		cfg.S3SecretKey,
	)
	if err != nil || cfg.S3Bucket == "" {
		slog.Warn("S3 not configured — documents endpoints disabled")
		docSvc = nil
	}

	//  Applications (Связан с клиентами для конвертации в дела)
	appRepo := applications.NewRepository(pool)
	appSvc := applications.NewService(appRepo, pool, clientSvc)
	appH := applications.NewHandler(appSvc, docSvc)

	// ── РОУТЫ И ЭНДПОИНТЫ ─────────────────────────────────────────────

	// System
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := pool.Ping(ctx); err != nil {
			http.Error(w, "db not ready", http.StatusServiceUnavailable)
			return
		}
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	r.Get("/swagger/*", httpSwagger.WrapHandler)

	// Auth / Profile
	h := NewHandlers(pool)
	r.With(am.RequireAuth).Get("/me", h.Me)
	r.With(am.RequireAuth, auth.RequireRole("chief")).Get("/admin/metrics", h.Metrics)

	// Applications
	r.Post("/applications", appH.Create)
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Get("/applications", appH.List)
		r.Get("/applications/{id}", appH.GetByID)
		r.Get("/applications/{id}/documents", appH.ListDocuments)
		r.Patch("/applications/{id}/status", appH.UpdateStatus)
		r.Post("/applications/{id}/convert", appH.Convert)
	})

	// Cases
	caseSvc := cases.NewService(cases.NewRepository(pool), auditSvc)
	caseH := cases.NewHandler(caseSvc)
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Post("/cases", caseH.Create)
		r.Get("/cases", caseH.List)
		r.Get("/cases/{id}", caseH.GetByID)
		r.Get("/cases/{id}/logs", caseH.GetCaseLogs)
		r.Put("/cases/{id}", caseH.Update)
		r.Delete("/cases/{id}", caseH.Delete)
		r.Patch("/cases/{id}/status", caseH.UpdateStatus)
		r.With(auth.RequireRole("chief")).Put("/cases/{id}/assign", caseH.Assign)
	})

	// Stages
	stageH := stages.NewHandler(stages.NewService(stages.NewRepository(pool), auditSvc))
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Get("/stages", stageH.ListStages)
		r.Get("/cases/{case_id}/stages", stageH.ListByCaseID)
		r.Post("/cases/{case_id}/stages", stageH.AddUpdate)
		r.Put("/cases/{case_id}/stages/{update_id}", stageH.UpdateUpdate)
	})

	// Participants
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Get("/cases/{id}/participants", partH.List)
		r.Post("/cases/{id}/participants", partH.Upsert)
		r.Delete("/cases/{id}/participants/{participantID}", partH.Delete)
	})

	// Client Portal
	cpH := clientportal.NewHandler(pool)
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth)
		r.Get("/me/client", cpH.GetMyProfile)
		r.Put("/me/client", cpH.UpdateMyProfile)
		r.Get("/me/cases", cpH.GetMyCases)
		r.Get("/me/cases/{id}", cpH.GetMyCase)
		r.Get("/me/cases/{id}/documents", cpH.GetMyCaseDocuments)
	})

	// Documents
	if docSvc != nil {
		docH := documents.NewHandler(docSvc)
		r.Group(func(r chi.Router) {
			r.Use(am.RequireAuth)
			r.Post("/cases/{id}/documents", docH.Upload)
			r.Get("/cases/{id}/documents", docH.ListByCase)
			r.Delete("/cases/{id}/documents/{docID}", docH.Delete)
		})
	}

	// Print / PDF
	if cfg.PrintServiceURL != "" {
		printH := printdoc.NewHandler(cfg.PrintServiceURL)
		r.Group(func(r chi.Router) {
			r.Use(am.RequireAuth, staffOnly)
			r.Get("/cases/{id}/print/insurance", printH.PrintInsuranceClaim)
			r.Get("/cases/{id}/print/damage", printH.PrintDamageClaim)
		})
	} else {
		slog.Warn("PRINT_SERVICE_URL not set — print endpoints disabled")
	}

	// Analytics (Новая архитектура)
    anaRepo := analytics.NewRepository(pool)  
    anaSvc := analytics.NewService(anaRepo)   
    anaH := analytics.NewHandler(anaSvc)      

    r.With(am.RequireAuth, staffOnly).Get("/insurance-companies", anaH.GetInsuranceList)
    r.With(am.RequireAuth, staffOnly).Get("/employees", anaH.GetEmployeesList)
    
    r.Route("/analytics", func(r chi.Router) {
        r.Use(am.RequireAuth, staffOnly)
        r.Get("/cases", anaH.GetCaseStats)
        r.Get("/overdue", anaH.GetOverdue)
        r.Get("/lawyers", anaH.GetLawyersWorkload)
        r.Get("/insurance", anaH.GetInsuranceStats)
        r.Get("/finance", anaH.GetFinanceStats)
        r.Get("/applications", anaH.GetApplicationConversion)

        r.Get("/conversion", anaH.GetApplicationConversion) 
        r.Get("/stage-duration", anaH.GetStageDuration)
        r.Get("/min-date", anaH.GetMinDate)
    })

	// Clients
	r.Route("/clients", func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Get("/", clientH.List)
		r.Post("/", clientH.Create)
		r.Get("/{id}", clientH.GetByID)
		r.Put("/{id}", clientH.Update)
	})

	// ── Offices ───────────────────────────────────────────────────────────
	offRepo := office.NewRepository(pool)
	offHandler := office.NewHandler(offRepo)
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, staffOnly)
		r.Get("/offices", offHandler.List)
		r.With(auth.RequireRole("chief")).Post("/offices", offHandler.Create)
		r.With(auth.RequireRole("chief")).Put("/offices/{id}", offHandler.Update)
	})

	// ── Employees (Управление стаффом) ────────────────────────────────────
	r.Group(func(r chi.Router) {
		r.Use(am.RequireAuth, auth.RequireRole("chief"))
		r.Post("/employees", empH.Create)
		r.Get("/admin/staff", empH.List)
		r.Put("/employees/{id}", empH.Update)
		r.Delete("/employees/{id}", empH.Delete)
	})

	return r
}
