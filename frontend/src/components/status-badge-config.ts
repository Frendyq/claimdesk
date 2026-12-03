export interface StatusBadgeVisual {
  wrap: string;
  dot: string;
  label: string;
  pulse?: boolean;
  text: string;
}

type StatusBadgePreset = Omit<StatusBadgeVisual, 'text'>;

const STATUS_MAP: Record<string, StatusBadgePreset> = {
  new: { wrap: 'bg-slate-50 text-slate-600 border-slate-200', dot: 'bg-slate-400', label: 'Новое' },
  reviewing: { wrap: 'bg-orange-50 text-orange-600 border-orange-200', dot: 'bg-orange-500', label: 'Проверка' },
  accepted: { wrap: 'bg-emerald-50 text-emerald-600 border-emerald-200', dot: 'bg-emerald-500', label: 'Принято' },
  rejected: { wrap: 'bg-rose-50 text-rose-600 border-rose-200', dot: 'bg-rose-500', label: 'Отказ' },
  active: { wrap: 'bg-violet-50/50 text-[#301d55] border-violet-200', dot: 'bg-[#301d55]', label: 'В работе', pulse: true },
  suspended: { wrap: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', label: 'Пауза' },
  closed: { wrap: 'bg-slate-900 text-white border-slate-900 shadow-md', dot: 'bg-emerald-400', label: 'Закрыто' },
  archived: { wrap: 'bg-slate-50 text-slate-400 border-slate-100', dot: 'bg-slate-300', label: 'Архив' },
  resumed: { wrap: 'bg-cyan-50 text-cyan-700 border-cyan-200', dot: 'bg-cyan-500', label: 'Возобновлено', pulse: true },
};

const FALLBACK: StatusBadgePreset = {
  wrap: 'bg-slate-100 text-slate-500 border-slate-200',
  dot: 'bg-slate-400',
  label: 'Неизвестно',
};

export function normalizeStatusKey(status: string): string {
  return status.trim().toLowerCase();
}

export function resolveStatusBadgeConfig(status: string, label?: string): StatusBadgeVisual {
  const config = STATUS_MAP[normalizeStatusKey(status)] ?? FALLBACK;
  const text = label?.trim() || config.label;

  return {
    ...config,
    text,
  };
}
