export type CaseStatusKey = 'new' | 'active' | 'suspended' | 'closed' | 'archived' | 'resumed';

export interface CaseStatusOption {
  id: number;
  key: CaseStatusKey;
  label: string;
}

export const CASE_STATUS_IDS = {
  new: 1,
  active: 2,
  suspended: 3,
  closed: 4,
  archived: 5,
  resumed: 6,
} as const;

export const CASE_STATUS_OPTIONS: CaseStatusOption[] = [
  { id: CASE_STATUS_IDS.new, key: 'new', label: 'Новое' },
  { id: CASE_STATUS_IDS.active, key: 'active', label: 'В работе' },
  { id: CASE_STATUS_IDS.suspended, key: 'suspended', label: 'Приостановлено' },
  { id: CASE_STATUS_IDS.closed, key: 'closed', label: 'Закрыто' },
  { id: CASE_STATUS_IDS.archived, key: 'archived', label: 'Архив' },
  { id: CASE_STATUS_IDS.resumed, key: 'resumed', label: 'Возобновлено' },
];

export const CASE_STATUS_TABS = [
  { id: 0, label: 'Все' },
  { id: CASE_STATUS_IDS.new, label: 'Новые' },
  { id: CASE_STATUS_IDS.active, label: 'В работе' },
  { id: CASE_STATUS_IDS.suspended, label: 'Пауза' },
  { id: CASE_STATUS_IDS.closed, label: 'Закрыто' },
  { id: CASE_STATUS_IDS.archived, label: 'Архив' },
  { id: CASE_STATUS_IDS.resumed, label: 'Возобновлено' },
] as const;

const CASE_STATUS_KEY_BY_ID: Record<number, CaseStatusKey> = {
  [CASE_STATUS_IDS.new]: 'new',
  [CASE_STATUS_IDS.active]: 'active',
  [CASE_STATUS_IDS.suspended]: 'suspended',
  [CASE_STATUS_IDS.closed]: 'closed',
  [CASE_STATUS_IDS.archived]: 'archived',
  [CASE_STATUS_IDS.resumed]: 'resumed',
};

const ALLOWED_NEXT_STATUS_IDS: Record<number, number[]> = {
  [CASE_STATUS_IDS.new]: [CASE_STATUS_IDS.active],
  [CASE_STATUS_IDS.active]: [CASE_STATUS_IDS.suspended, CASE_STATUS_IDS.closed],
  [CASE_STATUS_IDS.suspended]: [CASE_STATUS_IDS.active, CASE_STATUS_IDS.closed],
  [CASE_STATUS_IDS.closed]: [CASE_STATUS_IDS.archived],
  [CASE_STATUS_IDS.archived]: [CASE_STATUS_IDS.resumed],
  [CASE_STATUS_IDS.resumed]: [CASE_STATUS_IDS.suspended, CASE_STATUS_IDS.closed],
};

export function resolveCaseStatusKey(statusId: number): CaseStatusKey {
  return CASE_STATUS_KEY_BY_ID[statusId] ?? 'new';
}

export function isArchivedCase(statusId: number): boolean {
  return statusId === CASE_STATUS_IDS.archived;
}

export function getAllowedCaseStatusOptions(statusId: number, isChief: boolean): CaseStatusOption[] {
  const nextIds = ALLOWED_NEXT_STATUS_IDS[statusId] ?? [];

  return CASE_STATUS_OPTIONS.filter((option) => {
    if (!nextIds.includes(option.id)) {
      return false;
    }

    if (option.id === CASE_STATUS_IDS.archived && !isChief) {
      return false;
    }

    return true;
  });
}

export function canArchiveCase(statusId: number, isChief: boolean): boolean {
  return getAllowedCaseStatusOptions(statusId, isChief).some((option) => option.id === CASE_STATUS_IDS.archived);
}
