'use client'

import { useEffect, useState, useMemo, useCallback, memo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, FileText, Inbox, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { api } from '../../services/api';
import StaffLayout from '../../components/StaffLayout';
import StatusBadge from '../../components/StatusBadge';
import type { Case, CaseList } from '../../types';
import DashboardFilters from './DashboardFilters';
import { CASE_STATUS_TABS, resolveCaseStatusKey } from '../../cases/status-flow.js';
import { buildCasesListQuery, EMPTY_STAFF_CASE_FILTERS, type StaffCaseFilters } from './case-list-filters.js';

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.03, duration: 0.2 }
  })
};

// --- МЕМОИЗИРОВАННАЯ СТРОКА ---
const CaseRow = memo(({ c, i, navigate }: { c: Case, i: number, navigate: any }) => (
  <motion.tr
    custom={i}
    variants={rowVariants}
    initial="hidden"
    animate="visible"
    exit={{ opacity: 0 }}
    onClick={() => navigate(`/staff/cases/${c.case_id}`)}
    className="group hover:bg-[#301d55]/[0.02] cursor-pointer transition-colors transform-gpu"
  >
    <td className="px-8 py-5">
      <div className="flex items-center gap-4">
        <div className="w-9 h-9 bg-slate-50 border border-slate-100 text-slate-400 group-hover:bg-[#301d55] group-hover:text-white rounded-sm flex items-center justify-center transition-all">
          <FileText size={14} />
        </div>
        <span className="text-sm font-black text-[#301d55] font-mono tracking-tighter uppercase">
          {c.case_number ?? `#${c.case_id}`}
        </span>
      </div>
    </td>
    <td className="px-6 py-5 font-bold text-xs text-slate-500 uppercase tracking-tight">{c.case_type || '—'}</td>
    <td className="px-6 py-5 text-center"><StatusBadge status={resolveCaseStatusKey(c.case_status_id)} /></td>
    <td className="px-6 py-5 font-mono text-xs font-black tracking-widest text-slate-400">
      {new Date(c.created_at).toLocaleDateString('ru-RU')}
    </td>
    <td className="px-8 py-5 text-right">
      <div className="inline-flex p-1.5 text-slate-300 group-hover:text-[#301d55] rounded-sm transition-all">
        <ChevronRight size={16} />
      </div>
    </td>
  </motion.tr>
));

export default function CasesList() {
  const navigate = useNavigate();
  
  // --- STATE ---
  const [cases, setCases] = useState<Case[]>([]);
  const [total, setTotal] = useState(0);
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(''); 
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 5; 

  const [filters, setFilters] = useState<StaffCaseFilters>(EMPTY_STAFF_CASE_FILTERS);
  const [employees, setEmployees] = useState([]);
  const [insurances, setInsurances] = useState([]);
  const [stages, setStages] = useState([]);
  const [minDate, setMinDate] = useState('2025-01-01');

  // 1. СТАБИЛЬНЫЙ DEBOUNCE 
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); 
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // 2. СЛОВАРИ 
  useEffect(() => {
    const fetchDicts = async () => {
      const [emp, ins, st, min] = await Promise.allSettled([
        api.get('/employees'), 
        api.get('/insurance-companies'), 
        api.get('/stages'),
        api.get('/analytics/min-date') 
      ]);

      if (emp.status === 'fulfilled') setEmployees(emp.value ?? []); 
      if (ins.status === 'fulfilled') setInsurances(ins.value ?? []); 
      if (st.status === 'fulfilled') setStages(st.value ?? []);
      if (min.status === 'fulfilled' && min.value?.min_date) {
        setMinDate(min.value.min_date);
      }
    };
    fetchDicts();
  }, []);

  // 3. УМНАЯ ЗАГРУЗКА ДАННЫХ 
  const loadCases = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    try {
      const query = buildCasesListQuery({
        page,
        limit,
        tab,
        filters,
        search: debouncedSearch,
      });

      const data = await api.get(`/cases?${query}`, { signal }) as CaseList;
      setCases(data.data ?? []);
      setTotal(data.total ?? 0);
    } catch (err: any) {
      if (err.name !== 'AbortError') console.error("Load Error:", err);
    } finally {
      setLoading(false);
    }
  }, [tab, page, filters, debouncedSearch, limit]);

  useEffect(() => {
    const controller = new AbortController();
    loadCases(controller.signal);
    return () => controller.abort();
  }, [loadCases]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / limit)), [total, limit]);

  return (
    <StaffLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 transform-gpu">
        
        {/* ХЕДЕР С ТАБАМИ И ПОИСКОМ */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="inline-flex p-1 bg-slate-50 border border-[#301d55]/5 rounded-[20px] shadow-sm">
            {CASE_STATUS_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setPage(1); }}
                className={`relative px-6 py-2.5 rounded-[16px] text-[10px] uppercase tracking-[0.2em] font-black transition-all ${
                  tab === t.id ? 'text-white' : 'text-slate-400 hover:text-[#301d55]'
                }`}
              >
                {tab === t.id && (
                  <motion.div layoutId="activeTab" className="absolute inset-0 bg-[#301d55] rounded-[16px] shadow-lg shadow-violet-900/20" />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative group flex-1 min-w-[320px]">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors" size={16} />
              <input
                className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-[18px] text-sm font-bold focus:outline-none focus:border-[#301d55]/30 focus:ring-4 focus:ring-violet-50 transition-all placeholder:text-slate-300"
                placeholder="Поиск по делу, адресу или телефону клиента..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Link to="/staff/cases/new" className="bg-[#301d55] text-white h-[52px] px-8 rounded-[18px] font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-black active:scale-95 transition-all shadow-lg shadow-violet-900/10">
              <Plus size={16} strokeWidth={3} /> Создать
            </Link>
          </div>
        </div>

        {/* ФИЛЬТРЫ */}
        <div>
          <DashboardFilters 
            filters={filters} 
            setFilters={(n: StaffCaseFilters) => { setFilters(n); setPage(1); }} 
            employees={employees} 
            insurances={insurances} 
            stages={stages} 
            isChief={true} 
            minDate={minDate} 
            showClientPhone
          />
        </div>

        {/* ТАБЛИЦА */}
        <div className="bg-white rounded-[32px] border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-50/50 uppercase text-[10px] font-black tracking-[0.25em] text-slate-400">
                  <th className="px-8 py-6 text-left">ID / Номер реестра</th>
                  <th className="px-6 py-6 text-left">Категория</th>
                  <th className="px-6 py-6 text-center">Текущий статус</th>
                  <th className="px-6 py-6 text-left">Дата создания</th>
                  <th className="px-8 py-6 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                <AnimatePresence mode="popLayout">
                  {loading ? (
                    <LoadingRows key="loading" />
                  ) : cases.length === 0 ? (
                    <EmptyState key="empty" />
                  ) : (
                    cases.map((c, i) => (
                      <CaseRow key={c.case_id} c={c} i={i} navigate={navigate} />
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* ПАГИНАЦИЯ */}
          <div className="px-8 py-6 bg-slate-50/30 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Найдено результатов: <span className="text-[#301d55]">{total}</span>
              </span>
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-3">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl disabled:opacity-30 hover:border-[#301d55] hover:text-[#301d55] transition-all shadow-sm">
                  <ChevronLeft size={18} />
                </button>
                <div className="bg-white px-4 py-2 rounded-lg border border-slate-100 shadow-inner">
                  <span className="text-xs font-mono font-black text-[#301d55]">{page} <span className="text-slate-300 mx-1">/</span> {totalPages}</span>
                </div>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-xl disabled:opacity-30 hover:border-[#301d55] hover:text-[#301d55] transition-all shadow-sm">
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </StaffLayout>
  );
}

// --- ВСПОМОГАТЕЛЬНЫЕ КОМПОНЕНТЫ (МЕМОИЗИРОВАНЫ) ---

const LoadingRows = memo(() => (
  <tr className="w-full"><td colSpan={5} className="p-0">
    {[1, 2, 3, 4, 5].map((i) => (
      <div key={i} className="flex items-center w-full px-8 py-6 border-b border-slate-50 animate-pulse">
        <div className="w-[240px] flex items-center gap-4">
          <div className="h-10 w-10 bg-slate-100 rounded-lg" />
          <div className="space-y-2">
            <div className="h-3 w-24 bg-slate-100 rounded" />
            <div className="h-2 w-16 bg-slate-50 rounded" />
          </div>
        </div>
        <div className="flex-1 px-6"><div className="h-4 w-32 bg-slate-100 rounded" /></div>
        <div className="w-[180px] px-6 flex justify-center"><div className="h-6 w-20 bg-slate-100 rounded-full" /></div>
        <div className="w-[150px] px-6"><div className="h-3 w-16 bg-slate-100 rounded" /></div>
        <div className="w-[100px] px-8 flex justify-end"><div className="h-5 w-5 bg-slate-100 rounded" /></div>
      </div>
    ))}
  </td></tr>
));

const EmptyState = memo(() => (
  <tr><td colSpan={5} className="py-32 text-center">
    <div className="flex flex-col items-center justify-center opacity-40">
      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
        <Inbox size={32} className="text-slate-300" />
      </div>
      <h4 className="text-xs font-black uppercase tracking-[0.4em] text-[#301d55] mb-2">Записей не обнаружено</h4>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Попробуйте изменить параметры поиска или фильтры</p>
    </div>
  </td></tr>
));
