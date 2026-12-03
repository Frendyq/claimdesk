package metrics

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

var (
	// Считаем сколько PDF нагенерили
	PrintRequestsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "print_service_requests_total",
		Help: "Общее количество запросов на печать",
	}, []string{"path", "status"})

	// Замеряем время генерации (тут бакеты побольше, т.к. PDF — это долго)
	PrintDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "print_service_duration_seconds",
		Help:    "Сколько времени Chrome рожал PDF",
		Buckets: []float64{0.5, 1, 2, 5, 10, 20, 30, 60}, // до минуты
	}, []string{"path"})
)