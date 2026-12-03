'use client'

import { useState, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Printer, FileText, Loader2, UserCheck, Shield, Database, ChevronRight, AlertCircle } from 'lucide-react';
import StatusBadge from '../../../components/StatusBadge';
import { DetailRow } from './CaseInfo';
import { api, triggerDownload } from '../../../services/api';
import type { Case } from '../../../types';
import { CASE_STATUS_IDS, canArchiveCase, getAllowedCaseStatusOptions, isArchivedCase, resolveCaseStatusKey } from '../../../cases/status-flow.js';

interface CaseSidebarProps {
  cas: Case;
  offices: any[];
  employees: any[];
  isChief: boolean;
  newStatus: string;
  setNewStatus: (s: string) => void;
  saveStatus: () => Promise<void>;
  statusLoading: boolean;
  fmt: (iso?: string | null) => string;
  load: () => Promise<void>;
  archiveCase: () => Promise<void>;
  archiveLoading: boolean;
  deleteArchivedCase: () => Promise<void>;
  deleteLoading: boolean;
}

type PrintDoc = 'insurance' | 'damage';

// ---  АНИМАЦИИ ---
const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
} as const;

const blockVariants = {
  hidden: { opacity: 0, x: 20 },
  show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 25 } }
} as const;

const inputStyle = `w-full px-5 py-4 bg-white border border-slate-200 rounded-[22px] text-[11px] font-black uppercase tracking-widest 
                    outline-none focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 transition-all appearance-none cursor-pointer transform-gpu`;

// ---  ГЛАВНЫЙ КОМПОНЕНТ ---
const CaseSidebar = memo(({
  cas, offices, employees, isChief,
  newStatus, setNewStatus, saveStatus, statusLoading,
  fmt, load, archiveCase, archiveLoading,
  deleteArchivedCase, deleteLoading,
}: CaseSidebarProps) => {
  
  const [printing, setPrinting] = useState<PrintDoc | null>(null);
  const [printError, setPrintError] = useState<string | null>(null);

  // ✨ Оптимизируем поиск данных через useMemo
  const lawyerName = useMemo(() => 
    employees.find((e: any) => Number(e.id) === Number(cas.lawyer_employee_id))?.name
  , [employees, cas.lawyer_employee_id]);

  const officeName = useMemo(() => 
    offices.find((o: any) => String(o.office_id) === String(cas.office_id))?.name || '—'
  , [offices, cas.office_id]);

  const handlePrint = async (type: PrintDoc) => {
    setPrinting(type);
    setPrintError(null);
    try {
      const endpoint = `/cases/${cas.case_id}/print/${type}`;
      const blob = await api.downloadFile(endpoint);
      const filename = type === 'insurance' 
        ? `заявление_страхование_${cas.case_id}.pdf` 
        : `заявление_ущерб_${cas.case_id}.pdf`;
      triggerDownload(blob, filename);
    } catch (e: any) {
      setPrintError('Ошибка генерации: ' + (e?.message ?? 'сервер недоступен'));
    } finally {
      setPrinting(null);
    }
  };

  const isArchived = isArchivedCase(cas.case_status_id);
  const canMoveToArchive = canArchiveCase(cas.case_status_id, isChief);
  const statusOptions = useMemo(
    () => getAllowedCaseStatusOptions(cas.case_status_id, isChief).filter((option) => option.id !== CASE_STATUS_IDS.archived),
    [cas.case_status_id, isChief],
  );

  return (
    <motion.div 
      variants={containerVariants} 
      initial="hidden" 
      animate="show" 
      className="space-y-6 transform-gpu"
    >
      
      {/* ── 1. СТАТУС И УПРАВЛЕНИЕ ── */}
      <motion.div variants={blockVariants} className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 p-8 overflow-hidden relative">
        <div className="flex items-center justify-between mb-8">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <div className="p-1.5 bg-slate-50 rounded-lg text-[#301d55]">
              <Activity size={14} strokeWidth={3} />
            </div>
            Статус дела
          </div>
          <StatusBadge status={resolveCaseStatusKey(cas.case_status_id)} />
        </div>

        <div className="space-y-4 p-5 bg-slate-50/80 rounded-[28px] border border-slate-100/60 shadow-inner">
          <div className="relative group">
            <select className={inputStyle} value={newStatus} onChange={(e) => setNewStatus(e.target.value)} disabled={statusOptions.length === 0}>
              <option value="">{statusOptions.length > 0 ? 'Изменить статус...' : 'Нет доступных переходов'}</option>
              {statusOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <ChevronRight size={14} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:rotate-90 transition-transform" />
          </div>

          <button
            onClick={saveStatus}
            disabled={!newStatus || statusLoading || statusOptions.length === 0}
            className="w-full py-4 bg-[#301d55] text-white rounded-[20px] text-[11px] font-black uppercase tracking-[0.2em] hover:bg-black transition-all active:scale-[0.97] shadow-lg shadow-violet-900/20 disabled:opacity-40"
          >
            {statusLoading ? <Loader2 size={16} className="animate-spin mx-auto" /> : 'Подтвердить статус'}
          </button>

          {(isArchived || canMoveToArchive) && (
            <button
              onClick={() => void (isArchived ? deleteArchivedCase() : archiveCase())}
              disabled={archiveLoading || deleteLoading}
              className={`w-full py-4 rounded-[20px] text-[10px] font-black uppercase tracking-[0.2em] transition-all active:scale-[0.97] disabled:opacity-40 border border-transparent hover:border-rose-200 hover:bg-rose-50 ${isArchived ? 'text-rose-600 font-black' : 'text-slate-400'}`}
            >
              {archiveLoading || deleteLoading ? (
                <Loader2 size={16} className="animate-spin mx-auto" />
              ) : isArchived ? (
                'Удалить производство'
              ) : (
                'Переместить в архив'
              )}
            </button>
          )}
        </div>
      </motion.div>

      {/* ── 2. КУРАТОР ── */}
      <motion.div variants={blockVariants} className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 p-8">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
          <div className="p-1.5 bg-slate-50 rounded-lg text-[#301d55]">
            <UserCheck size={14} strokeWidth={3} />
          </div>
          Куратор дела
        </div>

        {cas.lawyer_employee_id ? (
          <div className="flex items-center gap-5 p-5 bg-[#301d55] rounded-[24px] text-white shadow-xl shadow-violet-900/20 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 blur-2xl pointer-events-none group-hover:scale-110 transition-transform duration-700" />
            
            <div className="w-12 h-12 rounded-[16px] bg-white/10 backdrop-blur-md flex items-center justify-center text-white text-[16px] font-black border border-white/10 shadow-inner relative z-10">
              {lawyerName?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0 relative z-10">
              <div className="text-[13px] font-black truncate tracking-tight uppercase">{lawyerName}</div>
              <div className="flex items-center gap-2 mt-1.5 opacity-80">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                <span className="text-[9px] font-black uppercase tracking-widest font-mono">На связи</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 border-2 border-dashed border-slate-200 rounded-[24px] flex flex-col items-center justify-center bg-slate-50/50">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Не назначен</span>
          </div>
        )}

        {isChief && (
          <div className="mt-6 pt-6 border-t border-slate-100">
            <div className="relative group">
              <select
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-[20px] text-[10px] font-black uppercase tracking-widest text-slate-600 outline-none focus:bg-white focus:border-[#301d55] transition-all appearance-none cursor-pointer"
                value={cas.lawyer_employee_id ?? ''}
                onChange={async (e) => {
                  const newId = e.target.value;
                  if (newId) {
                    await api.put(`/cases/${cas.case_id}/assign`, { lawyer_employee_id: parseInt(newId, 10) });
                    await load();
                  }
                }}
              >
                <option value="">Назначить куратора...</option>
                {employees.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
              <ChevronRight size={14} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:rotate-90 transition-transform" />
            </div>
          </div>
        )}
      </motion.div>

      {/* ── 3. ДОКУМЕНТООБОРОТ ── */}
      <motion.div variants={blockVariants} className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 p-8">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
          <div className="p-1.5 bg-slate-50 rounded-lg text-[#301d55]">
            <Printer size={14} strokeWidth={3} />
          </div>
          Печать заявлений
        </div>

        <div className="space-y-4">
          {[
            { id: 'insurance', label: 'Страховое заявление', color: 'blue', icon: Shield },
            { id: 'damage', label: 'Оценка ущерба', color: 'emerald', icon: FileText },
          ].map((doc) => {
            const Icon = doc.icon;
            const isCurrent = printing === doc.id;
            return (
              <button
                key={doc.id}
                onClick={() => void handlePrint(doc.id as PrintDoc)}
                disabled={printing !== null}
                className={`w-full group relative flex items-center gap-5 p-5 rounded-[24px] border transition-all active:scale-[0.98] ${
                  doc.color === 'blue'
                    ? 'bg-blue-50/30 border-blue-100 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/10'
                    : 'bg-emerald-50/30 border-emerald-100 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/10'
                } ${printing !== null && !isCurrent ? 'opacity-40 grayscale' : ''}`}
              >
                <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center transition-colors shadow-inner ${
                  doc.color === 'blue'
                    ? 'bg-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white'
                    : 'bg-emerald-100 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                }`}>
                  {isCurrent ? <Loader2 size={20} className="animate-spin" /> : <Icon size={20} strokeWidth={2.5} />}
                </div>
                <div className="text-left flex-1">
                  <div className="text-[12px] font-black text-slate-900 uppercase tracking-tight leading-none mb-1.5">
                    {doc.label}
                  </div>
                  <div className={`text-[9px] font-black uppercase tracking-[0.2em] ${doc.color === 'blue' ? 'text-blue-500' : 'text-emerald-500'}`}>
                    {isCurrent ? 'Генерация PDF...' : 'Скачать документ'}
                  </div>
                </div>
                <ChevronRight size={16} className={`ml-auto transition-all ${doc.color === 'blue' ? 'text-blue-300 group-hover:text-blue-600' : 'text-emerald-300 group-hover:text-emerald-600'} group-hover:translate-x-1`} />
              </button>
            );
          })}
        </div>

        <AnimatePresence>
          {printError && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="mt-5 p-4 bg-rose-50 border border-rose-100 rounded-[20px] text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-3"
            >
              <AlertCircle size={16} className="shrink-0" /> {printError}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ── 4. СИСТЕМНАЯ ИНФОРМАЦИЯ ── */}
      <motion.div variants={blockVariants} className="bg-slate-50/50 rounded-[32px] border border-slate-200 p-8 space-y-5">
        <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
          <Database size={12} /> Метаданные кейса
        </div>
        <DetailRow label="ID Кейса" value={`#${cas.case_id}`} />
        <DetailRow label="Филиал" value={officeName} />
        <DetailRow label="Регистрация" value={fmt(cas.created_at)} />
        <DetailRow label="Апдейт" value={fmt(cas.updated_at)} />
      </motion.div>
      
    </motion.div>
  );
});

export default CaseSidebar;
