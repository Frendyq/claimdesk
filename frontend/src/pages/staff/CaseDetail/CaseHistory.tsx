'use client'

import React, { useState, useMemo, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { History, Edit2, Plus, X, Calendar, MessageSquare, CheckCircle2, ChevronRight, ChevronDown } from 'lucide-react'; 
import type { Stage, StageUpdate } from '../../../types';

interface CaseHistoryProps {
  stages: Stage[];
  stageUpdates: StageUpdate[];
  addStage: boolean;
  setAddStage: (val: boolean) => void;
  stageForm: { stage_id: string; event_date: string; note: string };
  setStageForm: React.Dispatch<React.SetStateAction<{ stage_id: string; event_date: string; note: string }>>;
  addStageUpdate: () => Promise<void>;
  updateStageUpdate: (id: number) => Promise<void>; 
  stageLoading: boolean;
  fmt: (iso?: string | null) => string;
}

// --- СТИЛИ ---
const inputStyle = `w-full px-5 py-4 bg-white border border-slate-200 rounded-[20px] text-[12px] font-bold text-slate-900 
                    focus:outline-none focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 transition-all placeholder:text-slate-300`;
const labelStyle = "block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 mb-3 group-focus-within:text-[#301d55] transition-colors";

// Анимации
const formVariants = {
  hidden: { opacity: 0, height: 0 },
  show: { opacity: 1, height: "auto", transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2 } }
} as const;

const itemVariants = {
  hidden: { opacity: 0, x: -15 },
  show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 300, damping: 25 } }
} as const;

export default function CaseHistory({
  stages = [], stageUpdates = [], addStage, setAddStage, stageForm, 
  setStageForm, addStageUpdate, updateStageUpdate, stageLoading, fmt
}: CaseHistoryProps) {
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  // 1. Логика "Показать еще"
  const reversedUpdates = useMemo(() => [...stageUpdates].reverse(), [stageUpdates]);
  const visibleUpdates = useMemo(() => expanded ? reversedUpdates : reversedUpdates.slice(0, 3), [reversedUpdates, expanded]);
  const hasMore = reversedUpdates.length > 3;

  const handleEditInit = useCallback((u: StageUpdate) => {
    setStageForm({
      stage_id: u.stage_id.toString(),
      event_date: u.event_date ? new Date(u.event_date).toISOString().slice(0, 16) : '',
      note: u.note || ''
    });
    setEditingId(u.update_id); 
    setAddStage(true);
  }, [setStageForm, setAddStage]);

  const handleCancel = useCallback(() => {
    setEditingId(null);
    setAddStage(false);
    setStageForm({ stage_id: '', event_date: '', note: '' });
  }, [setStageForm, setAddStage]);

  return (
    <div className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden flex flex-col h-full min-h-[500px] transform-gpu">
      
      {/* HEADER */}
      <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] flex items-center gap-3">
          <div className="p-1.5 bg-white rounded-xl text-[#301d55] shadow-sm border border-slate-100">
            <History size={14} strokeWidth={3} />
          </div>
          Этапы дела
        </h3>
        <button 
          onClick={editingId ? handleCancel : () => setAddStage(!addStage)} 
          className={`flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-5 py-3 rounded-[16px] transition-all active:scale-95 shadow-sm ${
            addStage 
              ? 'text-rose-500 bg-rose-50 border border-rose-100' 
              : 'text-white bg-[#301d55] hover:bg-black shadow-lg shadow-violet-900/20'
          }`}
        >
          {addStage ? <X size={14} strokeWidth={3} /> : <Plus size={14} strokeWidth={3} />}
          <span>{addStage ? (editingId ? 'Отмена' : 'Закрыть') : 'Добавить'}</span>
        </button>
      </div>

      {/* ФОРМА  */}
      <AnimatePresence>
        {addStage && (
          <motion.div 
            variants={formVariants} initial="hidden" animate="show" exit="exit"
            className={`border-b border-slate-100 overflow-hidden ${editingId ? 'bg-amber-50/30' : 'bg-slate-50/50'}`}
          >
            <div className="p-8 space-y-6">
              <div className="flex flex-col gap-6"> 
                <div className="group">
                  <label className={labelStyle}>Выберите этап</label>
                  <div className="relative">
                    <select 
                      className={`${inputStyle} appearance-none cursor-pointer`} 
                      value={stageForm.stage_id} 
                      onChange={e => setStageForm(sf => ({ ...sf, stage_id: e.target.value }))}
                    >
                      <option value="">Не выбрано</option>
                      {stages.map(s => <option key={s.stage_id} value={s.stage_id}>{s.name}</option>)}
                    </select>
                    <ChevronRight size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none group-focus-within:rotate-90 group-focus-within:text-[#301d55] transition-all" />
                  </div>
                </div>

                <div className="group">
                  <label className={labelStyle}>Дата и время события</label>
                  <div className="relative">
                    <Calendar size={16} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors" />
                    <input 
                      type="datetime-local" 
                      className={`${inputStyle} pl-12 font-mono text-[11px]`}
                      value={stageForm.event_date} 
                      onChange={e => setStageForm(sf => ({ ...sf, event_date: e.target.value }))} 
                    />
                  </div>
                </div>
              </div>

              <div className="group">
                <label className={labelStyle}>Заметки</label>
                <div className="relative">
                  <MessageSquare size={16} className="absolute left-5 top-5 text-slate-300 group-focus-within:text-[#301d55] transition-colors" />
                  <textarea 
                    className={`${inputStyle} pl-12 min-h-[100px] resize-none`}
                    placeholder="Что именно произошло?" 
                    value={stageForm.note} 
                    onChange={e => setStageForm(sf => ({ ...sf, note: e.target.value }))} 
                  />
                </div>
              </div>

              <button 
                onClick={() => editingId ? updateStageUpdate(editingId) : addStageUpdate()} 
                disabled={stageLoading || !stageForm.stage_id} 
                className="w-full bg-[#301d55] text-white py-5 rounded-[22px] text-[11px] font-black uppercase tracking-[0.3em] hover:bg-black transition-all active:scale-[0.98] disabled:opacity-40 shadow-xl shadow-violet-900/20 flex items-center justify-center gap-3"
              >
                {stageLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 size={18} strokeWidth={2.5} />}
                <span>{editingId ? 'Обновить запись' : 'Зафиксировать'}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ТАЙМЛАЙН  */}
      <div className="p-10 flex-1 overflow-y-auto custom-scrollbar bg-white relative">
        {reversedUpdates.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-300 py-12 opacity-40">
            <History size={32} className="mb-4" />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#301d55]">История пуста</span>
          </div>
        ) : (
          <div className="flex flex-col gap-10 relative">
            {/* Линия таймлайна */}
            <div className="absolute left-[11px] top-4 bottom-4 w-[2px] bg-slate-100" />
            
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleUpdates.map((u) => (
                <HistoryItem key={u.update_id} u={u} fmt={fmt} onEdit={() => handleEditInit(u)} />
              ))}
            </AnimatePresence>

            {/*  Кнопка "Развернуть"  */}
            {hasMore && (
                      <button
                        onClick={() => setExpanded(!expanded)}
                className="ml-12 py-3 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#301d55] bg-slate-50 hover:bg-white rounded-[18px] border border-dashed border-slate-200 transition-all active:scale-95 shadow-sm"
                      >
                        <ChevronDown size={14} className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
                        {expanded ? 'Свернуть' : `Показать еще (${reversedUpdates.length})`}
                      </button>
                    )}
          </div>
        )}
      </div>
    </div>
  );
}

// Элемент списка 
const HistoryItem = memo(({ u, fmt, onEdit }: any) => (
  <motion.div 
    layout
    variants={itemVariants}
    initial="hidden" animate="show" exit={{ opacity: 0, x: 20 }}
    className="relative pl-12 group"
  >
    <div className="absolute left-0 top-1.5 w-[24px] h-[24px] bg-white border-[6px] border-[#301d55] rounded-full z-10 shadow-sm group-hover:border-blue-500 group-hover:scale-110 transition-all duration-300" />
    <div className="flex justify-between items-start gap-4">
      <div className="space-y-1">
        <h4 className="text-[14px] font-black text-slate-900 uppercase tracking-tight leading-none group-hover:text-[#301d55] transition-colors">{u.stage_name}</h4>
        <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest font-mono">{fmt(u.event_date ?? u.created_at)}</div>
      </div>
      <button onClick={onEdit} className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-[#301d55] hover:bg-slate-50 rounded-[12px] transition-all active:scale-90"><Edit2 size={14} strokeWidth={2.5} /></button>
    </div>
    {u.note && (
      <div className="mt-4 p-5 bg-slate-50/50 border border-slate-100/60 rounded-[24px] group-hover:bg-white group-hover:shadow-lg transition-all duration-300 relative">
        <div className="absolute left-[-5px] top-5 w-2.5 h-2.5 bg-inherit border-l border-b border-slate-100/60 rotate-45" />
        <p className="text-[13px] text-slate-600 font-bold leading-relaxed italic">«{u.note}»</p>
      </div>
    )}
  </motion.div>
));