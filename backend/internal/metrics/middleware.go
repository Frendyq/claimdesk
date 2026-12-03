package metrics

import (
	"net/http"
	"time"
)

// PrometheusMiddleware — это наш "шпион", который следит за каждым запросом
func PrometheusMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()

		next.ServeHTTP(w, r)

		duration := time.Since(start).Seconds()

		HttpDuration.WithLabelValues(r.URL.Path, r.Method).Observe(duration)

		// В идеале сюда еще добавить статус-код (200, 404, 500), но пока так
		HttpRequestsTotal.WithLabelValues(r.URL.Path, r.Method, "200").Inc()
	})
}
