'use client'

import { useState, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Activity, User, FileText, RefreshCw, Trash2, 
  Clock, ChevronRight, ChevronDown, ListFilter 
} from "lucide-react";

// --- ⚙️ СТАТИКА И ХЕЛПЕРЫ ---
interface LogEntry {
  log_id: number;
  employee_name: string;
  action: string;
  details: any;
  created_at: string;
}

const renderValue = (val: any) => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') return JSON.stringify(val); 
  return String(val);
};

const ACTION_MAP: Record<string, { icon: any, label: string, color: string }> = {
  STATUS_CHANGE: { icon: RefreshCw, label: "Изменил статус", color: "text-amber-500" },
  STAGE_ADD:     { icon: Activity,  label: "Добавил этап",  color: "text-blue-600" },
  STAGE_UPDATE:  { icon: Activity,  label: "Обновил этап",  color: "text-indigo-600" },
  DOC_UPLOAD:    { icon: FileText,  label: "Загрузил файл", color: "text-emerald-600" },
  DOC_DELETE:    { icon: Trash2,    label: "Удалил файл",   color: "text-rose-600" },
  CASE_EDIT:     { icon: User,      label: "Правил дело",   color: "text-violet-600" },
};

// Анимации (TS-Safe)
const listVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } }
} as const;

const itemVariants = {
  hidden: { opacity: 0, x: -15, filter: 'blur(4px)' },
  show: { opacity: 1, x: 0, filter: 'blur(0px)', transition: { type: "spring", stiffness: 300, damping: 25 } }
} as const;

// --- 🏎️ ГЛАВНЫЙ КОМПОНЕНТ ---
export default function CaseLogs({ logs = [], fmt }: { logs: LogEntry[]; fmt: (iso: string) => string; }) {
  const [expanded, setExpanded] = useState(false);

  // ✨ Умная фильтрация: последние 3 или все
  const visibleLogs = useMemo(() => {
    return expanded ? logs : logs.slice(0, 3);
  }, [logs, expanded]);

  const hasMore = logs.length > 3;

  return (
    <motion.div 
      layout
      className="bg-white rounded-[40px] border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden mt-8 transform-gpu"
    >
      
      {/* HEADER */}
      <div className="px-10 py-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-2.5 bg-white rounded-xl text-[#301d55] shadow-sm border border-slate-100">
            <Clock size={20} strokeWidth={2.5} />
          </div>
          <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">
            Журнал активности
          </h3>
        </div>
        <div className="px-3 py-1 bg-slate-100 text-slate-400 rounded-full text-[9px] font-black uppercase tracking-widest">
          Audit Log
        </div>
      </div>

      <div className="p-10">
        {logs.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center opacity-30 text-[#301d55]">
            <ListFilter size={32} className="mb-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">История пуста</span>
          </div>
        ) : (
          <div className="relative flex flex-col gap-10">
            {/* Линия таймлайна */}
            <div className="absolute left-[23px] top-4 bottom-4 w-[2px] bg-slate-100" />
            
            <motion.div 
              variants={listVariants} 
              initial="hidden" 
              animate="show" 
              className="space-y-10"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleLogs.map((log) => (
                  <LogItem key={log.log_id} log={log} fmt={fmt} />
                ))}
              </AnimatePresence>
            </motion.div>

            {/* ✨ КНОПКА РАЗВЕРНУТЬ ✨ */}
            {hasMore && (
              <motion.button
                layout
                onClick={() => setExpanded(!expanded)}
                className="ml-16 py-3 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#301d55] bg-slate-50 hover:bg-white rounded-[18px] border border-dashed border-slate-200 transition-all active:scale-95 shadow-sm"
              >
                <ChevronDown size={14} className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
                {expanded ? 'Свернуть журнал' : `Показать всё (${logs.length - 3})`}
              </motion.button>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// --- 🕵️‍♀️ ЭЛЕМЕНТ ЖУРНАЛА (Memo-оптимизирован) ---
const LogItem = memo(({ log, fmt }: { log: LogEntry; fmt: (iso: string) => string }) => {
  const config = ACTION_MAP[log.action] || { icon: Activity, label: log.action, color: "text-slate-400" };
  const Icon = config.icon;

  return (
    <motion.div 
      layout
      variants={itemVariants}
      className="relative pl-16 group"
    >
      {/* Иконка события */}
      <div className="absolute left-0 top-0 w-12 h-12 bg-white border-2 border-slate-100 rounded-[18px] flex items-center justify-center shadow-sm z-10 group-hover:border-[#301d55] group-hover:scale-110 transition-all duration-300">
        <Icon size={18} strokeWidth={2.5} className={config.color} />
      </div>

      <div className="flex flex-col pt-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
          <span className="text-[13px] font-black text-slate-900 uppercase tracking-tight group-hover:text-[#301d55] transition-colors">
            {log.employee_name}
          </span>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
            {config.label}
          </span>
          <span className="ml-auto text-[9px] font-black text-slate-300 font-mono">
            {fmt(log.created_at)}
          </span>
        </div>

        {/* ДЕТАЛИ ИЗМЕНЕНИЙ */}
        {log.details && (
          <div className="mt-2 p-5 bg-slate-50/50 rounded-[24px] border border-slate-100/60 group-hover:bg-white group-hover:shadow-lg group-hover:shadow-[#301d55]/5 transition-all duration-300 relative">
             <div className="absolute left-[-5px] top-5 w-2.5 h-2.5 bg-inherit border-l border-b border-slate-100/60 rotate-45" />
            
            {log.details.info && (
              <div className="text-[10px] font-black text-[#301d55] uppercase tracking-widest flex items-center gap-2 mb-3">
                <span className="w-1 h-1 rounded-full bg-[#301d55]" />
                {log.details.info}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {log.details.old && log.details.old !== log.details.new && (
                <>
                  <div className="px-3 py-1.5 bg-rose-50/50 border border-rose-100/50 text-rose-500 rounded-[12px] text-[10px] font-bold line-through font-mono">
                    {renderValue(log.details.old)}
                  </div>
                  <ChevronRight size={14} className="text-slate-300" />
                </>
              )}
              
              {(log.details.new || log.details.info) && (
                <div className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-[12px] text-[10px] font-bold font-mono shadow-sm">
                  {renderValue(log.details.new || log.details.info)}
                </div>
              )}
            </div>

            {log.details.note && (
              <div className="mt-3 text-[12px] text-slate-500 font-bold italic leading-relaxed border-l-2 border-slate-200 pl-4">
                «{log.details.note}»
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
});