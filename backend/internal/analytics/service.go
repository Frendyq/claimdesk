package analytics

import (
	"context"
	"time"
)

type Service struct {
	repo *Repository
}

func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

func (s *Service) GetCaseStats(ctx context.Context, lawyerID, insuranceID, stageID, start, end string) (map[string]int, error) {
	return s.repo.GetCaseStats(ctx, lawyerID, insuranceID, stageID, start, end)
}

func (s *Service) GetOverdueCount(ctx context.Context, lawyerID, start, end string) (int, error) {
	return s.repo.GetOverdueCount(ctx, lawyerID, start, end)
}

func (s *Service) GetLawyersWorkload(ctx context.Context, start, end string) (map[string]int, error) {
	return s.repo.GetLawyersWorkload(ctx, start, end)
}

func (s *Service) GetConversion(ctx context.Context, start, end string) (map[string]any, error) {
	apps, casesCount, rate, err := s.repo.GetConversion(ctx, start, end)
	if err != nil { return nil, err }
	return map[string]any{"apps": apps, "cases": casesCount, "rate": rate}, nil
}

func (s *Service) GetStageDuration(ctx context.Context, start, end string) (map[string]float64, error) {
	return s.repo.GetStageDuration(ctx, start, end)
}

func (s *Service) GetMinDate(ctx context.Context) (time.Time, error) {
	return s.repo.GetMinDate(ctx)
}

func (s *Service) GetInsuranceStats(ctx context.Context) (map[string]int, error) {
	return s.repo.GetInsuranceStats(ctx)
}

func (s *Service) GetFinanceStats(ctx context.Context) (map[string]int, error) {
	return s.repo.GetFinanceStats(ctx)
}

func (s *Service) GetInsuranceList(ctx context.Context) ([]SimpleItem, error) {
	return s.repo.GetInsuranceList(ctx)
}

func (s *Service) GetEmployeesList(ctx context.Context) ([]SimpleItem, error) {
	return s.repo.GetEmployeesList(ctx)
}