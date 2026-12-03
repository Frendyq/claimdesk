package metrics

import (
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promauto"
)

var (
    // Считаем количество заходов на эндпоинты
	HttpRequestsTotal = promauto.NewCounterVec(prometheus.CounterOpts{
		Name: "claimdesk_requests_total",
		Help: "Сколько раз дернули наши ручки",
	}, []string{"path", "method", "status"})

    // Замеряем, как долго бэк "думает"
	HttpDuration = promauto.NewHistogramVec(prometheus.HistogramOpts{
		Name:    "claimdesk_request_duration_seconds",
		Help:    "Как быстро работает наш мега-бэк",
		Buckets: prometheus.DefBuckets,
	}, []string{"path", "method"})
)