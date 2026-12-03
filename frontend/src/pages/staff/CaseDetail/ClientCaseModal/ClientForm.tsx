'use client'

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Phone, CreditCard, Mail, Car, ShieldCheck, Edit3, Lock, Users } from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'ПОТЕРПЕВШИЙ', label: 'Потерпевший' },
  { value: 'ВИНОВНИК', label: 'Виновник' },
];

interface Props {
  form: any;
  setForm: (f: any) => void;
  disabled: boolean;
  status: string;
  setStatus: (s: string) => void;
  client?: any;
}

interface InputCellProps {
  label: string;
  icon?: any;
  locked?: boolean;
  children: React.ReactNode;
}

const InputCell = memo(({ label, icon: Icon, locked, children }: InputCellProps) => (
  <div className="space-y-2 group">
    <div className="flex items-center justify-between px-1">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] group-focus-within:text-[#301d55] transition-colors">
        {label}
      </label>
      {locked && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1 text-[9px] font-black text-slate-300 uppercase">
          <Lock size={10} />
        </motion.div>
      )}
    </div>
    <div className={`relative transform-gpu transition-all ${locked ? 'opacity-70' : 'focus-within:scale-[1.01]'}`}>
      {Icon && (
        <Icon 
          className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors ${locked ? 'text-slate-300' : 'text-slate-400 group-focus-within:text-[#301d55]'}`} 
          size={16} 
        />
      )}
      {children}
    </div>
  </div>
));

// --- ГЛАВНЫЙ КОМПОНЕНТ ---
const ClientForm = memo(({ form, setForm, disabled, status, setStatus }: Props) => {
  
  const inputBase = "w-full px-5 py-4 pl-12 rounded-[22px] text-[12px] font-bold outline-none transition-all placeholder:text-slate-300 transform-gpu";
  const inputActive = "bg-white border border-slate-200 text-slate-900 focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 shadow-sm";
  const inputLocked = "bg-slate-50/50 border border-slate-100 text-slate-500 cursor-not-allowed";

  const badgeVariants = {
    initial: { opacity: 0, scale: 0.9, y: 5 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.9, y: -5 }
  } as const;

  return (
    <div className="flex flex-col gap-6 transform-gpu">
      
      {/* ── 1. ВЫБОР РОЛИ ── */}
      <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/40">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-[18px] bg-[#301d55] text-white flex items-center justify-center shadow-lg shadow-violet-900/20">
            <Users size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] mb-1">
              Роль участника
            </h4>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest opacity-70 leading-relaxed">
              Определите статус клиента в текущем деле
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {ROLE_OPTIONS.map((option) => {
            const isActive = status === option.value;
            const isGuilty = option.value === 'ВИНОВНИК';
            
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatus(option.value)}
                className={`py-4 px-6 rounded-[20px] text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 border-2 ${
                  isActive 
                    ? isGuilty 
                      ? 'border-rose-500 bg-rose-500 text-white shadow-lg shadow-rose-900/20 scale-[1.03]' 
                      : 'border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-900/20 scale-[1.03]'
                    : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200 hover:bg-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 2. АНКЕТНЫЕ ДАННЫЕ ── */}
      <div className="rounded-[32px] border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/40 relative">
        
        <div className="flex justify-between items-start mb-8 gap-4">
          <div>
            <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em] mb-1">
              Личные данные
            </h4>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest opacity-70">
              {disabled ? 'Данные защищены синхронизацией' : 'Доступно ручное редактирование'}
            </p>
          </div>
          
          <AnimatePresence mode="wait">
            <motion.div 
              key={disabled ? 'synced' : 'manual'}
              variants={badgeVariants} initial="initial" animate="animate" exit="exit"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-widest shadow-sm ${
                disabled ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-amber-50 border-amber-100 text-amber-600'
              }`}
            >
              {disabled ? <ShieldCheck size={12} /> : <Edit3 size={12} />}
              {disabled ? 'Sync ON' : 'Manual'}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-5 relative z-10">
          <InputCell label="ФИО Клиента" icon={User} locked={disabled}>
            <input
              disabled={disabled}
              className={`${inputBase} ${disabled ? inputLocked : inputActive}`}
              value={form.full_name ?? ''}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Введите ФИО..."
            />
          </InputCell>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InputCell label="ИИН / БИН" icon={CreditCard} locked={disabled}>
              <input
                disabled={disabled}
                className={`${inputBase} ${disabled ? inputLocked : inputActive} font-mono`}
                value={form.iin ?? ''}
                onChange={(e) => setForm({ ...form, iin: e.target.value })}
                placeholder="12 цифр"
              />
            </InputCell>

            <InputCell label="Телефон" icon={Phone} locked={disabled}>
              <input
                disabled={disabled}
                className={`${inputBase} ${disabled ? inputLocked : inputActive} font-mono`}
                value={form.phone ?? ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+7 707..."
              />
            </InputCell>
          </div>

          <InputCell label="Электронная почта" icon={Mail} locked={disabled}>
            <input
              type="email"
              disabled={disabled}
              className={`${inputBase} ${disabled ? inputLocked : inputActive}`}
              value={form.email ?? ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="mail@example.kz"
            />
          </InputCell>

          <div className="h-px bg-slate-100 my-2" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <InputCell label="Транспортное средство" icon={Car} locked={disabled}>
              <input
                disabled={disabled}
                className={`${inputBase} ${disabled ? inputLocked : inputActive}`}
                value={form.vehicle_info ?? ''}
                onChange={(e) => setForm({ ...form, vehicle_info: e.target.value })}
                placeholder="Марка / Модель"
              />
            </InputCell>

            <InputCell label="Госномер" icon={Car} locked={disabled}>
              <input
                disabled={disabled}
                className={`${inputBase} ${disabled ? inputLocked : inputActive} font-mono uppercase`}
                value={form.vehicle_location ?? ''}
                onChange={(e) => setForm({ ...form, vehicle_location: e.target.value })}
                placeholder="000 AAA 00"
              />
            </InputCell>
          </div>
        </div>

        {/* Декоративный фон для заблокированного состояния */}
        {disabled && (
          <div className="absolute inset-0 bg-slate-50/10 pointer-events-none z-0" />
        )}
      </div>
    </div>
  );
});

export default ClientForm;