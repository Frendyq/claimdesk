package cases

import (
	"errors"
	"fmt"
)

const (
	newCaseStatusID       int64 = 1
	activeCaseStatusID    int64 = 2
	suspendedCaseStatusID int64 = 3
	closedCaseStatusID    int64 = 4
	archivedCaseStatusID  int64 = 5
	resumedCaseStatusID   int64 = 6
)

var (
	ErrCaseStatusRequired     = errors.New("case_status_id is required")
	ErrUnknownCaseStatus      = errors.New("unknown case status")
	ErrInvalidStatusTransition = errors.New("invalid case status transition")
	ErrArchiveRequiresChief   = errors.New("only chief can move cases to archive")
)

var allowedCaseStatusTransitions = map[int64][]int64{
	newCaseStatusID:       {activeCaseStatusID},
	activeCaseStatusID:    {suspendedCaseStatusID, closedCaseStatusID},
	suspendedCaseStatusID: {activeCaseStatusID, closedCaseStatusID},
	closedCaseStatusID:    {archivedCaseStatusID},
	archivedCaseStatusID:  {resumedCaseStatusID},
	resumedCaseStatusID:   {suspendedCaseStatusID, closedCaseStatusID},
}

func isKnownCaseStatusID(statusID int64) bool {
	switch statusID {
	case newCaseStatusID, activeCaseStatusID, suspendedCaseStatusID, closedCaseStatusID, archivedCaseStatusID, resumedCaseStatusID:
		return true
	default:
		return false
	}
}

func allowedNextCaseStatuses(statusID int64, canArchive bool) []int64 {
	next := allowedCaseStatusTransitions[statusID]
	if len(next) == 0 {
		return nil
	}

	result := make([]int64, 0, len(next))
	for _, candidate := range next {
		if candidate == archivedCaseStatusID && !canArchive {
			continue
		}
		result = append(result, candidate)
	}
	return result
}

func validateCaseStatusTransition(currentStatusID, nextStatusID int64, canArchive bool) error {
	if nextStatusID == 0 {
		return ErrCaseStatusRequired
	}
	if !isKnownCaseStatusID(nextStatusID) {
		return ErrUnknownCaseStatus
	}
	if currentStatusID == nextStatusID {
		return nil
	}
	if nextStatusID == archivedCaseStatusID && !canArchive {
		return ErrArchiveRequiresChief
	}

	for _, allowed := range allowedCaseStatusTransitions[currentStatusID] {
		if allowed == nextStatusID {
			return nil
		}
	}

	return fmt.Errorf("%w: %d -> %d", ErrInvalidStatusTransition, currentStatusID, nextStatusID)
}
