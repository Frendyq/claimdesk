'use client'

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Database, Keyboard, UserX, CheckCircle2, ShieldCheck, User, X } from 'lucide-react';
import type { ClientDirectoryItem } from './useClientLogic';

interface Props {
  search: string;
  setSearch: (s: string) => void;
  options: ClientDirectoryItem[];
  loading: boolean;
  selectedId: number | null;
  onSelect: (client: ClientDirectoryItem) => void;
  onManual: () => void;
}

// Анимации
const listVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } }
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  show: { 
    opacity: 1, 
    y: 0, 
    scale: 1, 
    transition: { type: "spring", stiffness: 350, damping: 25 } 
  },
  exit: { 
    opacity: 0, 
    scale: 0.96, 
    transition: { duration: 0.15 } 
  }
} as const;

// ---  ГЛАВНЫЙ КОМПОНЕНТ ---
const ClientSearch = memo(({ search, setSearch, options = [], loading, selectedId, onSelect, onManual }: Props) => {
  return (
    <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-8 shadow-xl shadow-slate-200/40 transform-gpu flex flex-col h-full max-h-[45rem]">
      
      {/* ── HEADER ── */}
      <div className="flex items-start justify-between gap-4 mb-8 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-[18px] bg-[#301d55] text-white flex items-center justify-center shadow-lg shadow-violet-900/20 shrink-0">
            <Database size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h4 className="text-[12px] font-black text-slate-900 uppercase tracking-[0.2em] mb-1">Реестр клиентов</h4>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed opacity-70">
              Поиск по базе ClaimDesk для синхронизации данных
            </p>
          </div>
        </div>
        
        <button
          type="button"
          onClick={onManual}
          className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-[14px] border border-slate-200 bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-500 hover:border-slate-900 hover:bg-white hover:text-slate-900 transition-all active:scale-95 shadow-sm"
        >
          <Keyboard size={14} />
          <span className="hidden sm:inline">Ручной ввод</span>
        </button>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="relative group mb-6 shrink-0">
        <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ФИО, ИИН, телефон или email..."
          className="w-full pl-12 pr-12 py-4 bg-slate-50/80 border border-slate-200 rounded-[22px] text-[12px] font-bold text-slate-900 outline-none focus:bg-white focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 transition-all placeholder:text-slate-300 transform-gpu"
        />
        <AnimatePresence>
          {search && (
            <motion.button 
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
              onClick={() => setSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-7 h-7 bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full flex items-center justify-center transition-all active:scale-90"
            >
              <X size={14} strokeWidth={3} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* ── RESULTS ── */}
      <div className="rounded-[28px] border border-slate-100 bg-slate-50/30 overflow-hidden flex-1 flex flex-col min-h-[350px]">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
          <AnimatePresence mode="wait">
            
            {loading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full flex flex-col items-center justify-center gap-4 py-20">
                <div className="relative">
                  <div className="w-10 h-10 border-4 border-slate-100 rounded-full" />
                  <div className="w-10 h-10 border-4 border-[#301d55] border-t-transparent rounded-full animate-spin absolute top-0" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Скан базы...</span>
              </motion.div>
            ) : options.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="h-full flex flex-col items-center justify-center text-center p-10">
                <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-slate-200 mb-5 border border-slate-100 shadow-inner">
                  <UserX size={28} strokeWidth={2} />
                </div>
                <div className="text-[13px] font-black text-slate-900 uppercase tracking-tight mb-2">Профиль не найден</div>
                <p className="text-[10px] text-slate-400 font-bold tracking-widest max-w-[200px] uppercase leading-relaxed opacity-60">Попробуйте другой запрос или введите данные с нуля.</p>
              </motion.div>
            ) : (
              <motion.div key="list" variants={listVariants} initial="hidden" animate="show" className="space-y-2">
                {options.map((client) => {
                  const isActive = selectedId === client.client_id;
                  
                  return (
                    <motion.button
                      layout
                      variants={itemVariants}
                      key={client.client_id}
                      type="button"
                      onClick={() => onSelect(client)}
                      className={`w-full text-left p-4 rounded-[22px] transition-all duration-300 border-2 group relative overflow-hidden ${
                        isActive 
                          ? 'bg-[#301d55] border-[#301d55] shadow-xl shadow-violet-900/20' 
                          : 'bg-white border-transparent hover:border-[#301d55]/10 hover:shadow-lg'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4 relative z-10">
                        <div className="min-w-0 flex-1">
                          
                          <div className={`text-[14px] font-black truncate tracking-tight mb-2 flex items-center gap-2 transition-colors ${
                            isActive ? 'text-white' : 'text-slate-900 group-hover:text-[#301d55]'
                          }`}>
                            {isActive ? <CheckCircle2 size={16} className="text-emerald-400" /> : <User size={16} className="text-slate-200" />}
                            {client.full_name || `ID: ${client.client_id}`}
                          </div>
                          
                          <div className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] font-mono font-bold transition-colors ${
                            isActive ? 'text-white/60' : 'text-slate-400'
                          }`}>
                            {client.phone && <span>{client.phone}</span>}
                            {client.iin && <span className="opacity-50">/</span>}
                            {client.iin && <span>{client.iin}</span>}
                          </div>
                          
                        </div>
                        
                        {client.has_account && (
                          <div className={`shrink-0 p-2 rounded-xl border shadow-sm transition-colors ${
                            isActive ? 'bg-white/10 border-white/10 text-white' : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                          }`}>
                            <ShieldCheck size={14} strokeWidth={2.5} />
                          </div>
                        )}
                      </div>
                      
                      {isActive && (
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-10 -mt-10 blur-2xl pointer-events-none" />
                      )}
                    </motion.button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
});

export default ClientSearch;