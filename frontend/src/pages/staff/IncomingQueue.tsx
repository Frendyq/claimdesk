'use client'

import { useEffect, useState, useMemo, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  CheckCircle,
  Inbox,
  FileText,
  Phone,
  User,
  AlertCircle,
  Hash,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  Download,
  Loader2,
} from 'lucide-react';

import { api } from '../../services/api';
import StaffLayout from '../../components/StaffLayout';
import StatusBadge from '../../components/StatusBadge';
import type { Application, ApplicationList, AppStatus } from '../../types';

const TABS: { id: number; status: AppStatus | ''; label: string }[] = [
  { id: 0, status: '', label: 'Все' },
  { id: 1, status: 'new', label: 'Новые' },
  { id: 2, status: 'reviewing', label: 'В работе' },
  { id: 3, status: 'accepted', label: 'Принятые' },
  { id: 4, status: 'rejected', label: 'Отказ' },
];

const NEXT_STATUS: Partial<Record<AppStatus, AppStatus>> = { new: 'reviewing', reviewing: 'accepted' };
const NEXT_LABEL: Partial<Record<AppStatus, string>> = { new: 'Взять в работу', reviewing: 'Утвердить' };

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.03, duration: 0.2 },
  }),
};

interface ApplicationDocument {
  id: number;
  original_filename: string;
  size_bytes: number;
  uploaded_at?: string;
  created_at?: string;
  download_url?: string;
}

const AppRow = memo(({ a, i, isSelected, onSelect }: { a: Application; i: number; isSelected: boolean; onSelect: (app: Application) => void }) => (
  <motion.div
    layout
    custom={i}
    variants={rowVariants}
    initial="hidden"
    animate="visible"
    exit={{ opacity: 0 }}
    onClick={() => onSelect(a)}
    className={`flex items-center h-[92px] px-4 cursor-pointer transition-colors border-b border-slate-50 transform-gpu ${
      isSelected ? 'bg-[#301d55]/[0.04]' : 'hover:bg-slate-50/80'
    }`}
  >
    <div className="w-20 pl-4 font-mono text-xs font-black text-slate-300">#{a.application_id}</div>
    <div className="flex-1 px-4 min-w-0">
      <div className="text-sm font-black text-slate-900 uppercase tracking-tight truncate group-hover:text-[#301d55] transition-colors">{a.full_name}</div>
      <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 opacity-60 truncate">{a.phone}</div>
    </div>
    <div className="w-32 flex justify-center"><StatusBadge status={a.status} /></div>
    <div className="w-32 pr-4 text-right font-mono text-[10px] font-black text-slate-400 uppercase">
      {new Date(a.created_at).toLocaleDateString('ru-RU')}
    </div>
  </motion.div>
));

const GhostRow = () => <div className="h-[92px] border-b border-slate-50/20" />;

const DetailItem = memo(({ icon, label, value, bold, mono }: any) => (
  <div className="space-y-1.5">
    <span className="flex items-center gap-2 text-[10px] font-black text-slate-300 uppercase tracking-widest">{icon} {label}</span>
    <div className={`text-[15px] ${bold ? 'font-black uppercase tracking-tighter text-[#301d55]' : 'font-bold text-slate-700'} ${mono ? 'font-mono' : ''}`}>{value}</div>
  </div>
));

export default function IncomingQueue() {
  const nav = useNavigate();

  const [apps, setApps] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [tab, setTab] = useState(1);
  const [sel, setSel] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [convertError, setConvertError] = useState('');
  const [docs, setDocs] = useState<ApplicationDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState('');

  const limit = 5;
  const activeStatus = useMemo(() => TABS.find((item) => item.id === tab)?.status ?? '', [tab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
      if (activeStatus) params.append('status', activeStatus);
      if (debouncedSearch.trim()) params.append('q', debouncedSearch.trim());

      const data = await api.get(`/applications?${params.toString()}`, { signal }) as ApplicationList;
      setApps(data.data ?? []);
      setTotal(data.total ?? 0);
    } catch (e: any) {
      if (e.name !== 'AbortError') console.error(e);
    } finally {
      setLoading(false);
    }
  }, [activeStatus, debouncedSearch, page]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!sel) {
      setDocs([]);
      setDocsError('');
      return;
    }

    let cancelled = false;
    setDocsLoading(true);
    setDocsError('');

    api.get(`/applications/${sel.application_id}/documents`)
      .then((response) => {
        if (cancelled) return;
        setDocs(Array.isArray(response) ? response as ApplicationDocument[] : []);
      })
      .catch((e: any) => {
        if (cancelled) return;
        setDocs([]);
        setDocsError(e?.message ?? 'Не удалось загрузить вложения');
      })
      .finally(() => {
        if (!cancelled) {
          setDocsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sel]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / limit)), [total]);

  const handleStatus = async (app: Application, status: AppStatus) => {
    setBusy(app.application_id);
    try {
      await api.patch(`/applications/${app.application_id}/status`, { status });
      setSel(null);
      await load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(null);
    }
  };

  const handleConvert = async (app: Application) => {
    setBusy(app.application_id);
    setConvertError('');
    try {
      const result = await api.post(`/applications/${app.application_id}/convert`);
      setSel(null);
      if ((result as any)?.case_id) nav(`/staff/cases/${(result as any).case_id}`);
      else await load();
    } catch (e: any) {
      setConvertError(e.message);
    } finally {
      setBusy(null);
    }
  };

  const formatDocDate = (iso?: string) =>
    iso ? new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(iso)) : '-';

  const formatDocSize = (size: number) =>
    size < 1024 ? `${size} Б` : size < 1024 * 1024 ? `${Math.round(size / 1024)} КБ` : `${(size / (1024 * 1024)).toFixed(1)} МБ`;

  const openDoc = (doc: ApplicationDocument) => {
    if (!doc.download_url) return;
    window.open(doc.download_url, '_blank', 'noopener,noreferrer');
  };

  return (
    <StaffLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-10 transform-gpu">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 pt-4 animate-slide-up">
          <div className="inline-flex p-1 bg-slate-100/50 border border-slate-200/60 rounded-[20px] shadow-inner relative">
            {TABS.map((item) => (
              <button
                key={item.id}
                onClick={() => { setTab(item.id); setSel(null); setPage(1); }}
                className={`relative px-6 py-2.5 rounded-[16px] text-[10px] font-black uppercase tracking-widest transition-all z-10 ${
                  tab === item.id ? 'text-white' : 'text-slate-400 hover:text-slate-900'
                }`}
              >
                {tab === item.id && (
                  <motion.div layoutId="activeQueueTab" className="absolute inset-0 bg-[#301d55] rounded-[16px] shadow-lg shadow-violet-950/20" />
                )}
                <span className="relative z-20">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="relative group flex-1 xl:max-w-md">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              className="w-full pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-[22px] text-sm font-bold focus:outline-none focus:border-[#301d55]/30 transition-all shadow-sm"
              placeholder="Поиск по клиентам..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className={`flex-1 bg-white rounded-[32px] border border-slate-200/60 shadow-xl overflow-hidden transition-all duration-500 transform-gpu ${sel ? 'lg:max-w-[calc(100%-432px)]' : 'w-full'}`}>
            <div className="flex items-center h-14 bg-slate-50/50 border-b border-slate-100 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-4">
              <div className="w-20 pl-4">ID</div>
              <div className="flex-1 px-4">Клиент</div>
              <div className="w-32 text-center">Статус</div>
              <div className="w-32 pr-4 text-right">Дата</div>
            </div>

            <div className="relative min-h-[460px] bg-white">
              <AnimatePresence mode="popLayout" initial={false}>
                {loading ? (
                  <LoadingRows count={limit} />
                ) : apps.length === 0 ? (
                  <EmptyState />
                ) : (
                  <motion.div key="content" className="flex flex-col">
                    {apps.map((app, index) => (
                      <AppRow
                        key={app.application_id}
                        i={index}
                        a={app}
                        isSelected={sel?.application_id === app.application_id}
                        onSelect={setSel}
                      />
                    ))}
                    {apps.length < limit && [...Array(limit - apps.length)].map((_, index) => <GhostRow key={`ghost-${index}`} />)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="px-8 py-5 bg-slate-50/30 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Найдено: <span className="text-[#301d55]">{total}</span>
              </span>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1} className="w-9 h-9 flex items-center justify-center bg-white border border-slate-200 rounded-xl disabled:opacity-30 hover:border-[#301d55] transition-all shadow-sm">
                    <ChevronLeft size={16} />
                  </button>
                  <div className="px-3 py-1.5 bg-white rounded-lg border border-slate-100">
                    <span className="text-xs font-mono font-black text-[#301d55]">{page} / {totalPages}</span>
                  </div>
                  <button onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page === totalPages} className="w-9 h-9 flex items-center justify-center bg-white border border-slate-200 rounded-xl disabled:opacity-30 hover:border-[#301d55] transition-all shadow-sm">
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>

          <AnimatePresence>
            {sel && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="w-full lg:w-[400px] bg-white rounded-[32px] border-2 border-[#301d55] shadow-2xl sticky top-24 overflow-hidden z-20"
              >
                <div className="px-8 py-6 bg-[#301d55] text-white flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <Hash size={18} className="text-violet-300" />
                    <h3 className="text-lg font-black uppercase tracking-tighter italic">Заявка {sel.application_id}</h3>
                  </div>
                  <button onClick={() => setSel(null)} className="hover:bg-white/10 p-2 rounded-full transition-all"><X size={20} /></button>
                </div>

                <div className="p-8 space-y-8">
                  <div className="space-y-6">
                    <DetailItem icon={<User size={14} />} label="Клиент" value={sel.full_name} bold />
                    <DetailItem icon={<Phone size={14} />} label="Телефон" value={sel.phone} mono />

                    <div className="space-y-3">
                      <span className="flex items-center gap-2 text-[10px] font-black text-slate-300 uppercase tracking-widest"><FileText size={14} /> Ситуация</span>
                      <div className="text-[13px] text-slate-700 leading-relaxed font-bold bg-slate-50 p-6 rounded-[24px] border border-slate-100 italic shadow-inner">
                        {sel.description ? `«${sel.description}»` : 'Описание отсутствует'}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <span className="flex items-center gap-2 text-[10px] font-black text-slate-300 uppercase tracking-widest"><Paperclip size={14} /> Вложения</span>

                      {docsLoading ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                          <Loader2 size={14} className="animate-spin" /> Загружаем файлы...
                        </div>
                      ) : docsError ? (
                        <div className="p-3 bg-rose-50 text-rose-600 rounded-[18px] text-[11px] font-bold">
                          {docsError}
                        </div>
                      ) : docs.length === 0 ? (
                        <div className="p-4 bg-slate-50 rounded-[20px] border border-slate-100 text-xs font-bold text-slate-400">
                          Файлы к заявке не прикреплены
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {docs.map((doc) => (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => openDoc(doc)}
                              className="w-full flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-[18px] border border-slate-100 hover:border-[#301d55]/20 hover:bg-white transition-all text-left"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-black text-slate-700 truncate">{doc.original_filename}</div>
                                <div className="text-[10px] font-bold text-slate-400 mt-1">
                                  {formatDocSize(doc.size_bytes)} • {formatDocDate(doc.uploaded_at ?? doc.created_at)}
                                </div>
                              </div>
                              <Download size={14} className="text-slate-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    {convertError && <div className="p-4 bg-rose-50 text-rose-600 rounded-[20px] text-[10px] font-black uppercase flex items-center gap-2"><AlertCircle size={14} /> {convertError}</div>}

                    {NEXT_STATUS[sel.status] && (
                      <button onClick={() => handleStatus(sel, NEXT_STATUS[sel.status]!)} disabled={busy === sel.application_id} className="w-full py-5 bg-[#301d55] text-white rounded-[22px] text-[11px] font-black uppercase tracking-[0.3em] flex items-center justify-center transition-all hover:shadow-lg active:scale-95">
                        {busy === sel.application_id ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : NEXT_LABEL[sel.status]}
                      </button>
                    )}

                    {sel.status === 'accepted' && !sel.case_id && (
                      <button onClick={() => handleConvert(sel)} disabled={busy === sel.application_id} className="w-full py-5 bg-emerald-500 text-white rounded-[22px] text-[11px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-3 transition-all hover:bg-emerald-600 shadow-lg shadow-emerald-500/20">
                        {busy === sel.application_id ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><CheckCircle size={18} strokeWidth={3} /> Открыть дело</>}
                      </button>
                    )}

                    {sel.status === 'reviewing' && (
                      <button onClick={() => handleStatus(sel, 'rejected')} disabled={busy === sel.application_id} className="w-full py-4 text-rose-500 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-rose-50 rounded-[20px] transition-all">
                        {busy === sel.application_id ? 'Ждём...' : 'Отклонить заявку'}
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </StaffLayout>
  );
}

const LoadingRows = memo(({ count }: { count: number }) => (
  <div className="flex flex-col">
    {[...Array(count)].map((_, index) => (
      <div key={`skeleton-${index}`} className="flex items-center h-[92px] px-4 border-b border-slate-50 animate-pulse">
        <div className="w-20 pl-4"><div className="h-3 w-8 bg-slate-100 rounded" /></div>
        <div className="flex-1 px-4"><div className="h-4 w-40 bg-slate-100 rounded mb-2" /><div className="h-3 w-24 bg-slate-50 rounded" /></div>
        <div className="w-32 flex justify-center"><div className="h-6 w-20 bg-slate-100 rounded-full" /></div>
        <div className="w-32 pr-4 flex justify-end"><div className="h-3 w-16 bg-slate-100 rounded" /></div>
      </div>
    ))}
  </div>
));

const EmptyState = memo(() => (
  <div className="h-[460px] flex flex-col items-center justify-center opacity-40">
    <Inbox size={40} className="text-slate-200 mb-4" />
    <h4 className="text-[12px] font-black text-[#301d55] uppercase tracking-widest">Тут пока пусто</h4>
  </div>
));
