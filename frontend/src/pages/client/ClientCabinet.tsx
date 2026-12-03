import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, CircleAlert, FilePlus2, FileText, ShieldCheck, User } from 'lucide-react';
import ClientHeader from '../../components/ClientHeader';
import StatusBadge from '../../components/StatusBadge';
import { resolveCaseStatusKey } from '../../cases/status-flow.js';
import { api } from '../../services/api';

interface CaseSummary {
  case_id: number;
  case_number?: string;
  case_type?: string;
  district?: string;
  accident_location?: string;
  accident_datetime?: string;
  case_status_id: number;
  participant_status?: string;
  insurance_name: string;
  lawyer_name: string;
  created_at: string;
  updated_at: string;
}

function participantRoleLabel(status?: string) {
  if (status === 'ПОТЕРПЕВШИЙ' || status === 'РџРћРўР•Р РџР•Р’РЁРР™') return 'Потерпевший';
  if (status === 'ВИНОВНИК' || status === 'Р’РРќРћР’РќРРљ') return 'Виновник';
  return '';
}

function formatDate(iso?: string) {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso));
}

export default function ClientCabinet() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/me/cases')
      .then((data: CaseSummary[]) => setCases(data ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const activeCount = useMemo(
    () => cases.filter((item) => ![4, 5].includes(item.case_status_id)).length,
    [cases],
  );
  const lastUpdate = useMemo(() => {
    const latest = [...cases].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0];
    return latest ? formatDate(latest.updated_at) : '-';
  }, [cases]);

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(5rem+env(safe-area-inset-bottom))] text-slate-900 md:pb-10">
      <ClientHeader />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="mb-6 grid gap-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">личный кабинет</p>
            <h1 className="mt-2 text-2xl font-black tracking-normal text-slate-900 sm:text-3xl">Мои дела</h1>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
              Здесь видны статусы, документы, этапы и обновления по вашим делам.
            </p>
          </div>
          <Link
            to="/apply"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
          >
            <FilePlus2 size={17} />
            Новая заявка
          </Link>
        </section>

        <section className="mb-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="text-2xl font-black text-slate-900">{cases.length}</div>
            <div className="mt-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">всего</div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="text-2xl font-black text-blue-700">{activeCount}</div>
            <div className="mt-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">активных</div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="truncate text-2xl font-black text-emerald-700">{lastUpdate}</div>
            <div className="mt-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">обновлено</div>
          </div>
        </section>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-36 animate-pulse rounded-2xl border border-slate-100 bg-white" />
            ))}
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white px-5 py-14 text-center">
            <CircleAlert size={38} className="mx-auto mb-3 text-slate-200" />
            <p className="text-base font-black text-slate-700">Дел пока нет</p>
            <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-slate-400">
              После обработки заявки дело появится здесь. Вы сможете отслеживать этапы и прикреплять документы.
            </p>
            <Link
              to="/apply"
              className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
            >
              <FilePlus2 size={17} />
              Подать заявку
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {cases.map((item) => {
              const role = participantRoleLabel(item.participant_status);

              return (
                <Link
                  key={item.case_id}
                  to={`/client/cases/${item.case_id}`}
                  className="group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/70"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                        <FileText size={19} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-base font-black text-slate-900">
                            {item.case_number ? `Дело №${item.case_number}` : `Дело #${item.case_id}`}
                          </h2>
                          <StatusBadge status={resolveCaseStatusKey(item.case_status_id)} />
                        </div>
                        {role && (
                          <span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-600">
                            {role}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight size={18} className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-500" />
                  </div>

                  <div className="mt-5 grid gap-2 text-xs font-bold text-slate-400">
                    {item.case_type && (
                      <div className="flex items-center gap-2">
                        <FileText size={13} />
                        {item.case_type}
                      </div>
                    )}
                    {item.insurance_name && (
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={13} />
                        {item.insurance_name}
                      </div>
                    )}
                    {item.accident_datetime && (
                      <div className="flex items-center gap-2">
                        <Calendar size={13} />
                        {formatDate(item.accident_datetime)}
                      </div>
                    )}
                    {item.lawyer_name && (
                      <div className="flex items-center gap-2">
                        <User size={13} />
                        {item.lawyer_name}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
