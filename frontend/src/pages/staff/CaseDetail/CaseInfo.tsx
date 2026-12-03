'use client'

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion'; 
import { 
  FileText, User, Info, MapPin, Calendar, 
  ShieldCheck, Save, Hash, Percent, AlignLeft, Edit3, ChevronDown
} from 'lucide-react';
import type { Case } from '../../../types';

const CASE_TYPES = ['ДТП с пострадавшими', 'ДТП без пострадавших', 'Повреждение имущества', 'Угон', 'Стихийное бедствие', 'Другое'];

// ---  АНИМАЦИИ ---
const modeVariants = {
  enter: { opacity: 0, y: 10, scale: 0.99 },
  center: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.3, ease: "easeOut", staggerChildren: 0.05 } },
  exit: { opacity: 0, y: -10, scale: 0.99, transition: { duration: 0.2 } }
} as const;

const itemVariants = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 25 } }
} as const;

// --- ОПТИМИЗИРОВАННЫЕ КОМПОНЕНТЫ ---
export const DetailRow = memo(({ label, value, icon: Icon, isBlue, onClick }: any) => (
  <motion.div 
    variants={itemVariants} 
    onClick={onClick}
    className={`space-y-1.5 group ${onClick ? 'cursor-pointer' : ''}`}
  >
    <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 group-hover:text-[#301d55] transition-colors">
      {Icon && <Icon size={12} strokeWidth={2.5} />}
      {label}
    </div>
    <div className={`text-[14px] font-black leading-tight break-words transition-all ${
      onClick ? 'text-slate-900 underline decoration-slate-200 underline-offset-4 group-hover:text-[#301d55] group-hover:decoration-[#301d55]' : 
      isBlue ? 'text-slate-900 group-hover:text-[#301d55]' : 'text-slate-700'
    }`}>
      {value ?? '—'}
    </div>
  </motion.div>
));

export const InputCell = memo(({ label, icon: Icon, children }: any) => (
  <motion.div variants={itemVariants} className="space-y-3 group">
    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-[#301d55] transition-colors">
      {label}
    </label>
    <div className="relative transform-gpu transition-all focus-within:scale-[1.01]">
      {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors z-10" size={16} />}
      {children}
    </div>
  </motion.div>
));

interface CaseInfoProps {
  cas: Case;
  editing: boolean;
  editForm: Partial<Case>;
  setEditForm: React.Dispatch<React.SetStateAction<Partial<Case>>>;
  saveEdit: () => Promise<void>;
  editLoading: boolean;
  client: any;
  setShowClientModal: (show: boolean) => void;
  insName?: string;
  insurances: any[];
  fmt: (iso?: string | null) => string;
  fmtDate: (iso?: string | null) => string;
}

export default function CaseInfo({
  cas, editing, editForm, setEditForm, saveEdit, editLoading,
  client, setShowClientModal, insName, insurances, fmt, fmtDate
}: CaseInfoProps) {
  
  const inputStyle = `w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-[22px] text-sm font-bold text-slate-900 
                      focus:outline-none focus:bg-white focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 
                      transition-all placeholder:text-slate-300 transform-gpu`;

  return (
    <motion.div 
      layout 
      className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden transform-gpu"
    >
      
      {/* ── HEADER ── */}
      <div className="px-8 py-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between relative">
        <h3 className="text-[11px] font-black text-slate-900 flex items-center gap-3 uppercase tracking-[0.2em]">
          <div className="w-8 h-8 rounded-[10px] bg-[#301d55] text-white flex items-center justify-center shadow-lg shadow-violet-900/20">
            <FileText size={14} strokeWidth={2.5} />
          </div>
          Сводка по делу
        </h3>
        
        <AnimatePresence mode="wait">
          {editing && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="flex items-center gap-2 px-4 py-1.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-full text-[9px] font-black uppercase tracking-widest"
            >
              <Edit3 size={12} className="animate-pulse" /> Режим правки
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── КОНТЕНТ ── */}
      <div className="p-8">
        <AnimatePresence mode="wait" initial={false}>
          {editing ? (
            /* ── РЕДАКТИРОВАНИЕ ── */
            <motion.div 
              key="edit"
              variants={modeVariants} initial="enter" animate="center" exit="exit"
              className="space-y-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                
                <InputCell label="Номер дела" icon={Hash}>
                  <input type="text" className={`${inputStyle} pl-12`} value={editForm.case_number ?? ''} onChange={e => setEditForm(ef => ({ ...ef, case_number: e.target.value }))} />
                </InputCell>

                <InputCell label="Район" icon={MapPin}>
                  <input type="text" className={`${inputStyle} pl-12`} value={editForm.district ?? ''} onChange={e => setEditForm(ef => ({ ...ef, district: e.target.value }))} />
                </InputCell>

                <InputCell label="Место ДТП" icon={MapPin}>
                  <input type="text" className={`${inputStyle} pl-12`} value={editForm.accident_location ?? ''} onChange={e => setEditForm(ef => ({ ...ef, accident_location: e.target.value }))} />
                </InputCell>

                <InputCell label="Гонорар %" icon={Percent}>
                  <input type="number" className={`${inputStyle} pl-12`} value={editForm.service_percentage ?? ''} onChange={e => setEditForm(ef => ({ ...ef, service_percentage: e.target.value === '' ? undefined : Number(e.target.value) }))} />
                </InputCell>
                
                <InputCell label="Страховая" icon={ShieldCheck}>
                  <div className="relative">
                    <select 
                      className={`${inputStyle} pl-12 appearance-none cursor-pointer`}
                      value={editForm.insurance_company_id ?? ''} 
                      onChange={e => setEditForm(ef => ({ ...ef, insurance_company_id: e.target.value === '' ? undefined : Number(e.target.value) }))}
                    >
                      <option value="">Не выбрано</option>
                      {insurances.map((ins: any) => <option key={ins.id} value={ins.id}>{ins.name}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </InputCell>
                
                <InputCell label="Категория" icon={Info}>
                  <div className="relative">
                    <select 
                      className={`${inputStyle} pl-12 appearance-none cursor-pointer`} 
                      value={editForm.case_type ?? ''} 
                      onChange={e => setEditForm(ef => ({ ...ef, case_type: e.target.value }))}
                    >
                      <option value="">—</option>
                      {CASE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </InputCell>

                <InputCell label="Дата и время ДТП" icon={Calendar}>
                  <input type="datetime-local" className={`${inputStyle} pl-12 font-mono text-[11px]`} value={fmtDate(editForm.accident_datetime)} onChange={e => setEditForm(ef => ({ ...ef, accident_datetime: e.target.value ? new Date(e.target.value).toISOString() : undefined }))} />
                </InputCell>
              </div>

              <div className="space-y-6 pt-6 border-t border-slate-100">
                {[
                  { k: 'description', l: 'Описание ситуации' }, 
                  { k: 'general_info', l: 'Внутренние заметки' }, 
                  { k: 'gai_info', l: 'Сведения от ГАИ' }
                ].map(f => (
                  <InputCell key={f.k} label={f.l}>
                    <textarea 
                      className={`${inputStyle} min-h-[100px] resize-none py-4`} 
                      placeholder="Введите данные..."
                      value={(editForm as any)[f.k] ?? ''} 
                      onChange={e => setEditForm(ef => ({ ...ef, [f.k]: e.target.value }))} 
                    />
                  </InputCell>
                ))}
              </div>

              <motion.div variants={itemVariants} className="pt-4">
                <button 
                  onClick={saveEdit} 
                  disabled={editLoading} 
                  className="w-full sm:w-auto bg-[#301d55] text-white px-10 py-4 rounded-[20px] font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-violet-900/20 flex items-center justify-center gap-3 hover:bg-black active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {editLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={18} />}
                  <span>{editLoading ? 'Сохранение...' : 'Обновить данные'}</span>
                </button>
              </motion.div>
            </motion.div>

          ) : (
            
            /* ── ПРОСМОТР ── */
            <motion.div 
              key="view"
              variants={modeVariants} initial="enter" animate="center" exit="exit"
              className="space-y-12"
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-y-10 gap-x-6">
                
                <DetailRow 
                  label="Основной клиент" 
                  value={client?.full_name ?? `ID: ${cas.client_id}`} 
                  icon={User} 
                  onClick={() => setShowClientModal(true)} 
                />

                <DetailRow label="Тип дела" value={cas.case_type} icon={Info} isBlue />
                <DetailRow label="Район" value={cas.district} icon={MapPin} isBlue />
                <DetailRow label="Адрес ДТП" value={cas.accident_location} icon={MapPin} isBlue />
                <DetailRow label="Дата события" value={fmt(cas.accident_datetime)} icon={Calendar} isBlue />
                <DetailRow label="Страховая" value={insName} icon={ShieldCheck} isBlue />
                <DetailRow label="Гонорар" value={cas.service_percentage ? `${cas.service_percentage}%` : '—'} icon={Percent} isBlue />
              </div>
              
              {(cas.description || cas.general_info || cas.gai_info) && (
                <div className="space-y-6 pt-8 border-t border-slate-100">
                  {[
                    { l: 'Описание ситуации', v: cas.description, icon: AlignLeft },
                    { l: 'Внутренняя сводка', v: cas.general_info, icon: FileText },
                    { l: 'Данные ГАИ / Полиции', v: cas.gai_info, icon: ShieldCheck }
                  ].filter(x => x.v).map((x, i) => (
                    <motion.div key={i} variants={itemVariants} className="bg-slate-50/50 p-6 rounded-[28px] border border-slate-100/60 shadow-inner group">
                      <span className="flex items-center gap-3 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-3 group-hover:text-[#301d55] transition-colors">
                        <div className="p-1.5 bg-white rounded-lg shadow-sm text-[#301d55]">
                          <x.icon size={14} />
                        </div>
                        {x.l}
                      </span>
                      <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap font-bold italic px-2">
                        «{x.v}»
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}