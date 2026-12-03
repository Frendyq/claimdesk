'use client';

import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserRound, ShieldCheck, Phone, CreditCard, Mail } from 'lucide-react';
import type { ClientDirectoryItem } from './client-form-utils.js';

interface Props {
  client: ClientDirectoryItem | null;
}

const cardVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.99 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 300, damping: 25 },
  },
  exit: { 
    opacity: 0, 
    y: -8, 
    scale: 0.99, 
    transition: { duration: 0.15 } 
  },
} as const;

// ---  ГЛАВНЫЙ КОМПОНЕНТ  ---
const SelectedClient = memo(({ client }: Props) => {
  return (
    <div className="rounded-[32px] border border-slate-200 bg-white p-6 sm:p-8 shadow-xl shadow-slate-200/40 space-y-6 transform-gpu">
      
      <AnimatePresence mode="wait">
        {client ? (
          <motion.div
            key="selected"
            variants={cardVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            className="rounded-[28px] border border-slate-100 bg-slate-50/60 p-6 shadow-inner relative overflow-hidden group"
          >
            {/* Декоративное свечение */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#301d55]/5 rounded-full -mr-10 -mt-10 blur-2xl pointer-events-none group-hover:scale-110 transition-transform duration-700" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 relative z-10">
              <div className="text-[17px] font-black text-slate-900 tracking-tight group-hover:text-[#301d55] transition-colors uppercase">
                {client.full_name || `ID: ${client.client_id}`}
              </div>

              <div
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-widest shadow-sm transition-all ${
                  client.has_account
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                <ShieldCheck size={14} strokeWidth={2.5} />
                {client.has_account ? 'Кабинет активен' : 'Локальный профиль'}
              </div>
            </div>

            {/* ИНФО-ГРИД */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8 relative z-10">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[9px] font-black text-slate-300 uppercase tracking-widest group-hover:text-[#301d55] transition-colors">
                  <Phone size={12} /> Контакт
                </div>
                <div className="text-[13px] font-bold text-slate-700 font-mono">
                  {client.phone || '—'}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[9px] font-black text-slate-300 uppercase tracking-widest group-hover:text-[#301d55] transition-colors">
                  <CreditCard size={12} /> Идентификатор
                </div>
                <div className="text-[13px] font-bold text-slate-700 font-mono">
                  {client.iin || '—'}
                </div>
              </div>

              <div className="sm:col-span-2 pt-4 border-t border-slate-200/50 space-y-2">
                <div className="flex items-center gap-2 text-[9px] font-black text-slate-300 uppercase tracking-widest group-hover:text-[#301d55] transition-colors">
                  <Mail size={12} /> Почта
                </div>
                <div className="text-[13px] font-bold text-slate-700 truncate">
                  {client.email || '—'}
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            variants={cardVariants}
            initial="hidden"
            animate="show"
            exit="exit"
            className="rounded-[28px] border-2 border-dashed border-slate-200 bg-slate-50/30 px-6 py-12 flex flex-col items-center justify-center text-center group"
          >
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center text-slate-200 mb-5 shadow-sm border border-slate-100 group-hover:scale-110 transition-transform">
              <UserRound size={24} strokeWidth={2.5} />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black text-[#301d55] uppercase tracking-[0.3em] opacity-40">
                Ожидание выбора
              </p>
              <p className="text-[9px] text-slate-400 font-bold tracking-widest uppercase opacity-60">
                Найдите клиента или введите данные вручную
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

export default SelectedClient;