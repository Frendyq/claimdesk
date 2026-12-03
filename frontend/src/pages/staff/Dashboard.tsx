'use client'

import { useEffect, useState, useMemo, useCallback, memo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import StaffLayout from '../../components/StaffLayout';
import StatusBadge from '../../components/StatusBadge';
import { Scale, Clock, ChevronRight, Zap, LayoutDashboard, BarChart3 } from 'lucide-react';
import type { Case, CaseList } from '../../types';
import DashboardFilters from './DashboardFilters';
import { StagePerformance } from './AnalyticsWidgets';
import { EMPTY_STAFF_CASE_FILTERS } from './case-list-filters.js';
import { resolveCaseStatusKey } from '../../cases/status-flow.js';
interface ConversionData { apps: number; rate: number; }

// --- МЕМОИЗИРОВАННЫЕ ПОД-КОМПОНЕНТЫ ---

const KPICard = memo(({ title, value, icon, variant = 'default', loading = false, isGlobal, isCaseFiltered }: any) => {
  const isPremium = variant === 'premium';
  return (
    <div className={`relative p-6 rounded-[28px] border transition-all duration-500 transform-gpu overflow-hidden h-[120px] flex items-center
      ${isPremium ? 'bg-[#301d55] text-white border-transparent shadow-lg' : 'bg-white border-slate-200 text-slate-900 shadow-sm'}
      ${isGlobal && isCaseFiltered ? 'ring-1 ring-slate-100' : ''}
    `}>
      <div className="relative z-10 w-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-2xl shrink-0 ${isPremium ? 'bg-white/10 text-violet-300' : 'bg-slate-50 text-slate-400'}`}>{icon}</div>
          <span className={`text-[10px] font-black uppercase tracking-[0.15em] leading-tight ${isPremium ? 'text-violet-300' : 'text-slate-400'}`}>{title}</span>
        </div>
        <div className="flex flex-col items-end pr-2">
          {loading ? <div className="h-10 w-20 bg-slate-100 animate-pulse rounded-xl" /> : 
          <div className={`text-5xl font-black tracking-tighter font-mono leading-none ${isPremium ? 'text-white' : 'text-[#130a24]'}`}>{value}</div>}
        </div>
      </div>
    </div>
  );
});

const CaseRow = memo(({ c, navigate }: { c: Case, navigate: any }) => (
  <tr onClick={() => navigate(`/staff/cases/${c.case_id}`)} className="group cursor-pointer transform-gpu">
    <td className="pl-6 py-5 bg-white border-y border-l border-slate-50 group-hover:border-violet-100 group-hover:bg-violet-50/30 transition-all duration-300 rounded-l-[24px]">
      <div className="flex flex-col gap-1">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ID Реестра</span>
        <span className="font-mono font-bold text-[#130a24]">{c.case_number ?? `#${c.case_id}`}</span>
      </div>
    </td>
    <td className="px-6 py-5 bg-white border-y border-slate-50 group-hover:border-violet-100 group-hover:bg-violet-50/30 transition-all duration-300">
      <div className="flex flex-col gap-1">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Категория</span>
        <span className="text-sm font-medium text-slate-700">{c.case_type ?? '—'}</span>
      </div>
    </td>
    <td className="px-6 py-5 bg-white border-y border-slate-50 group-hover:border-violet-100 group-hover:bg-violet-50/30 transition-all duration-300 hidden sm:table-cell">
       <div className="flex flex-col gap-1">
        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Создан</span>
        <span className="text-sm font-mono text-slate-500">{c.created_at ? new Date(c.created_at).toLocaleDateString('ru-RU') : '—'}</span>
      </div>
    </td>
    <td className="pr-6 py-5 bg-white border-y border-r border-slate-50 group-hover:border-violet-100 group-hover:bg-violet-50/30 transition-all duration-300 rounded-r-[24px] text-right">
      <div className="flex items-center justify-end gap-4">
        <StatusBadge status={resolveCaseStatusKey(c.case_status_id)} />
        <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-[#130a24] group-hover:text-white transition-colors duration-300">
          <ChevronRight size={14} className="text-slate-300 group-hover:text-white" />
        </div>
      </div>
    </td>
  </tr>
));

const TeamMember = memo(({ name, cnt, ratio }: { name: string, cnt: number, ratio: number }) => (
  <div className="group">
    <div className="flex justify-between items-end mb-2.5">
      <span className="text-xs font-black text-slate-600 group-hover:text-[#130a24] transition-colors">{name}</span>
      <span className="text-xs font-mono font-bold text-slate-400">{cnt} Дел</span>
    </div>
    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
      <div 
        className={`h-full rounded-full transition-all duration-1000 transform-gpu ${ratio > 0.8 ? 'bg-rose-500' : 'bg-[#301d55]'}`} 
        style={{ width: `${Math.min(ratio * 100, 100)}%` }} 
      />
    </div>
  </div>
));

// --- ОСНОВНОЙ КОМПОНЕНТ ---

export default function Dashboard() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'main' | 'performance'>('main');
  const [caseStats, setCaseStats] = useState<Record<string,number>>({});
  const [lawyers, setLawyers] = useState<Record<string,number>>({});
  const [recent, setRecent] = useState<Case[]>([]);
  const [conversion, setConversion] = useState<ConversionData | null>(null);
  const [bottlenecks, setBottlenecks] = useState({});
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState([]);
  const [insurances, setInsurances] = useState([]);
  const [stages, setStages] = useState([]);
  const [minDate, setMinDate] = useState('2025-01-01');
  const [filters, setFilters] = useState(EMPTY_STAFF_CASE_FILTERS);

  const isCaseFiltered = useMemo(() => Boolean(filters.lawyer_id || filters.insurance_id || filters.stage_id), [filters]);

  const loadDictionaries = useCallback(async () => {
    try {
      const [emp, ins, st, min] = await Promise.allSettled([
        api.get('/employees'), api.get('/insurance-companies'), api.get('/stages'), api.get('/analytics/min-date'),
      ]);
      if (emp.status === 'fulfilled') setEmployees(emp.value ?? []);
      if (ins.status === 'fulfilled') setInsurances(ins.value ?? []);
      if (st.status === 'fulfilled') setStages(st.value ?? []);
      if (min.status === 'fulfilled' && min.value?.min_date) setMinDate(min.value.min_date);
    } catch (err) { console.error(err); }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    const fullParams = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if(v) fullParams.append(k, v); });
    const qs = fullParams.toString() ? `?${fullParams.toString()}` : '';
    const dateQs = (filters.start_date && filters.end_date) ? `?start_date=${filters.start_date}&end_date=${filters.end_date}` : '';

    try {
      if (viewMode === 'main') {
        const [cs, lw, rc, conv] = await Promise.allSettled([
          api.get(`/analytics/cases${qs}`), api.get(`/analytics/lawyers${qs}`),
          api.get(`/cases${qs}${qs ? '&' : '?'}limit=5&sort=created_at&order=desc`),
          api.get(`/analytics/conversion${dateQs}`), 
        ]);
        if (cs.status === 'fulfilled') setCaseStats(cs.value ?? {});
        if (lw.status === 'fulfilled') setLawyers(lw.value ?? {});
        if (rc.status === 'fulfilled') setRecent((rc.value as CaseList).data ?? []);
        if (conv.status === 'fulfilled') setConversion(conv.value);
      } else {
        const btn = await api.get(`/analytics/stage-duration${qs}`);
        setBottlenecks(btn ?? {});
      }
    } finally { setLoading(false); }
  }, [filters, viewMode]);

  useEffect(() => { loadDictionaries(); }, [loadDictionaries]);
  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);

  const total = useMemo(() => Object.values(caseStats).reduce((a, b) => a + b, 0), [caseStats]);
  const active = (caseStats['В работе'] ?? 0) + (caseStats['Возобновлено'] ?? 0);
  const maxLoad = useMemo(() => Math.max(...Object.values(lawyers), 5), [lawyers]);

  return (
    <StaffLayout>
      <div className="min-h-screen bg-[#f8fafc] transform-gpu">
        <div className="max-w-7xl mx-auto px-6 space-y-8 relative z-10">
          
          <div className="flex items-center justify-between animate-slide-up transform-gpu">
            <div className="hidden lg:flex items-center gap-4 flex-1">
              <div className="h-px w-12 bg-slate-200" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-black text-[#130a24] uppercase tracking-widest">{new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase">Almaty, KZ</span>
              </div>
            </div>

            <div className="relative flex p-1.5 bg-white border border-slate-200 rounded-[28px] h-[40px] items-center shadow-sm">
              <div className={`absolute h-[28px] transition-all duration-600 ease-[cubic-bezier(0.23,1,0.32,1)] bg-[#301d55] rounded-[22px] shadow-lg shadow-violet-900/20 transform-gpu ${viewMode === 'main' ? 'w-[140px] left-1.5' : 'w-[180px] left-[146px]'}`} />
              <button onClick={() => setViewMode('main')} className={`relative z-10 flex items-center justify-center gap-3 w-[140px] h-full text-[11px] font-black uppercase tracking-[0.15em] transition-all duration-500 ${viewMode === 'main' ? 'text-white' : 'text-slate-400 hover:text-slate-600'}`}>
                <LayoutDashboard size={16} />Обзор
              </button>
              <button onClick={() => setViewMode('performance')} className={`relative z-10 flex items-center justify-center gap-3 w-[180px] h-full text-[11px] font-black uppercase tracking-[0.15em] transition-all duration-500 ${viewMode === 'performance' ? 'text-white' : 'text-slate-400 hover:text-slate-600'}`}>
                <BarChart3 size={16} />Эффективность
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-4 flex-1 justify-end">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-full border border-emerald-100">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">В системе</span>
              </div>
              <div className="h-px w-12 bg-slate-200" />
            </div>
          </div>

          <section className="animate-slide-up rounded-[32px] bg-white border border-slate-200/60 shadow-sm overflow-hidden">
            <DashboardFilters filters={filters} setFilters={setFilters} employees={employees} insurances={insurances} stages={stages} isChief={true} minDate={minDate} />
          </section>

          {viewMode === 'main' ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <KPICard title="Всего дел" value={total} icon={<Scale size={20}/>} variant="premium" loading={loading} />
                <KPICard title="В работе" value={active} icon={<Clock size={20}/>} loading={loading} />
                <KPICard title="Всего заявок" value={conversion?.apps || 0} icon={<Zap size={20}/>} loading={loading} isGlobal isCaseFiltered={isCaseFiltered} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-[32px] shadow-sm overflow-hidden animate-slide-up" style={{ animationDelay: '400ms' }}>
                  <div className="px-8 py-7 flex items-center justify-between border-b border-slate-100/50">
                    <div className="flex items-center gap-3"><div className="w-2 h-2 rounded-full bg-[#130a24]" /><h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Последние обновления</h3></div>
                    <Link to="/staff/cases" className="text-[10px] font-black uppercase tracking-[0.2em] text-[#130a24] hover:text-violet-600 transition-colors flex items-center gap-1 group">Все дела <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" /></Link>
                  </div>
                  <div className="p-5 overflow-x-auto">
                    <table className="w-full border-separate border-spacing-y-2">
                      <tbody>
                        {loading ? <TableSkeleton /> : recent.map((c) => (
                          <CaseRow key={c.case_id} c={c} navigate={navigate} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-[32px] p-8 shadow-sm flex flex-col animate-slide-up" style={{ animationDelay: '500ms' }}>
                  <div className="flex items-center justify-between mb-8"><h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Команда</h3></div>
                  <div className="space-y-6 flex-grow">
                    {Object.entries(lawyers).map(([name, cnt]) => (
                      <TeamMember key={name} name={name} cnt={cnt} ratio={cnt / maxLoad} />
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="animate-slide-up"><StagePerformance bottlenecks={bottlenecks} loading={loading} /></div>
          )}
        </div>
      </div>
    </StaffLayout>
  );
}

function TableSkeleton() { 
  return <>{[1, 2, 3].map((i) => (<tr key={i}><td colSpan={4} className="py-2"><div className="h-20 w-full bg-slate-50 rounded-[24px] animate-pulse" /></td></tr>))}</>; 
}
