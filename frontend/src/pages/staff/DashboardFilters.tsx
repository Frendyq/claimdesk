'use client'

import { memo } from 'react';
import { Filter, X, User, ShieldCheck, Activity, Calendar, Phone } from 'lucide-react';
import { EMPTY_STAFF_CASE_FILTERS, type StaffCaseFilters } from './case-list-filters.js';

const inkViolet = "#301d55";

// --- ФИЛЬТРЫ-юрситы ---
const FilterSelect = memo(({ icon: Icon, value, onChange, options, label, idKey, nameKey }: any) => {
  const isSelected = value !== '';

  return (
    <div className="relative flex-1 min-w-[200px] h-[52px] transform-gpu">
      {isSelected && (
        <svg 
          key={value}
          className="absolute inset-0 w-full h-full pointer-events-none z-0 will-change-transform"
          style={{ overflow: 'visible' }}
        >
          <rect x="0" y="0" width="100%" height="100%" rx="22" ry="22" fill="none" stroke={inkViolet} strokeWidth="2.5" strokeDasharray="800" strokeDashoffset="800" className="animate-draw" />
        </svg>
      )}

      <Icon size={16} className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-500 z-10 ${isSelected ? 'text-[#301d55]' : 'text-slate-400'}`} />
      
      <select 
        className={`relative z-20 w-full h-full pl-11 pr-12 bg-transparent border rounded-[22px] text-[10px] font-black uppercase tracking-[0.12em] outline-none transition-all duration-500 cursor-pointer appearance-none
          ${isSelected ? 'border-transparent text-[#301d55]' : 'bg-white/40 border-slate-200/60 text-slate-700'}`}
        value={value}
        onChange={onChange}
      >
        <option value="">{label}</option>
        {options?.map((opt: any) => (
          <option key={opt[idKey]} value={opt[idKey]}>{opt[nameKey]}</option>
        ))}
      </select>

      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none z-10">
        <div className={`rounded-full transition-all duration-700 transform-gpu ${isSelected ? 'w-2.5 h-2.5 bg-[#301d55] scale-100 shadow-[0_0_10px_rgba(19,10,36,0.3)]' : 'w-1.5 h-1.5 bg-[#301d55] scale-75'}`} />
      </div>
    </div>
  );
});

const FilterInput = memo(({ icon: Icon, value, onChange, placeholder }: any) => {
  const isSelected = value.trim() !== '';

  return (
    <div className="relative flex-1 min-w-[220px] h-[52px] transform-gpu">
      {isSelected && (
        <svg
          key={value}
          className="absolute inset-0 w-full h-full pointer-events-none z-0 will-change-transform"
          style={{ overflow: 'visible' }}
        >
          <rect x="0" y="0" width="100%" height="100%" rx="22" ry="22" fill="none" stroke={inkViolet} strokeWidth="2.5" strokeDasharray="800" strokeDashoffset="800" className="animate-draw" />
        </svg>
      )}

      <Icon size={16} className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-500 z-10 ${isSelected ? 'text-[#301d55]' : 'text-slate-400'}`} />

      <input
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`relative z-20 w-full h-full pl-11 pr-4 bg-transparent border rounded-[22px] text-[10px] font-black tracking-[0.12em] outline-none transition-all duration-500
          ${isSelected ? 'border-transparent text-[#301d55] uppercase' : 'bg-white/40 border-slate-200/60 text-slate-700 placeholder:text-slate-400'}`}
      />
    </div>
  );
});

// --- КРУПНАЯ КНОПКА ---
const AnimatedQuickButton = memo(({ label, isActive, onClick }: any) => (
  <div className="relative flex-1 h-full">
    {isActive && (
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 will-change-transform" style={{ overflow: 'visible' }}>
        <rect x="0" y="0" width="100%" height="100%" rx="18" ry="18" fill="none" stroke={inkViolet} strokeWidth="2.5" strokeDasharray="500" strokeDashoffset="500" className="animate-draw-sm" />
      </svg>
    )}
    <button
      onClick={onClick}
      className={`relative z-10 w-full h-full px-6 text-[10px] font-black uppercase tracking-widest rounded-[18px] transition-all duration-300 flex items-center justify-center ${
        isActive ? 'bg-white text-[#301d55] shadow-sm' : 'text-slate-500 hover:text-[#301d55] hover:bg-white/60'
      }`}
    >
      {label}
    </button>
  </div>
));

// --- ФИЛЬТР ВРЕМЕНИ ---
const TimeRangeFilter = memo(({ filters, setFilters, minDate }: any) => {
  const today = new Date().toISOString().split('T')[0];

  const getActiveRange = () => {
    if (!filters.start_date) return null;
    const start = new Date(filters.start_date);
    const end = new Date(today);
    return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  };

  const setRange = (days: number) => {
    const start = new Date();
    start.setDate(start.getDate() - days);
    setFilters({ ...filters, start_date: start.toISOString().split('T')[0], end_date: today });
  };

  const activeDays = getActiveRange();
  const isCustomActive = Boolean(filters.start_date) && activeDays !== 0 && activeDays !== 7 && activeDays !== 30;

  const openPicker = (e: any) => {
    try {
      if ('showPicker' in HTMLInputElement.prototype) {
        e.currentTarget.showPicker();
      }
    } catch (err) {}
  };

  return (
    <div className="relative w-full h-[52px] flex flex-wrap md:flex-nowrap items-center justify-between gap-3 transform-gpu z-10">
      
      {/* ЛЕВАЯ ЧАСТЬ */}
      <div className="flex-1 flex items-center gap-2 h-full bg-slate-100/40 p-1.5 rounded-[22px] border border-white/60">
        {[
          { label: 'Сегодня', days: 0 },
          { label: 'Неделя', days: 7 },
          { label: 'Месяц', days: 30 },
        ].map((r) => (
          <AnimatedQuickButton key={r.label} label={r.label} isActive={activeDays === r.days} onClick={() => setRange(r.days)} />
        ))}
      </div>

      {/* ПРАВАЯ ЧАСТЬ */}
      <div className={`relative flex-1 h-full flex items-center justify-around gap-2 px-3 rounded-[22px] transition-all duration-500 border
        ${isCustomActive ? 'bg-white border-transparent shadow-sm' : 'bg-white/40 border-white/60'}`}>
        
        {isCustomActive && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-0 will-change-transform" style={{ overflow: 'visible' }}>
            <rect x="0" y="0" width="100%" height="100%" rx="22" ry="22" fill="none" stroke={inkViolet} strokeWidth="2.5" strokeDasharray="2000" strokeDashoffset="2000" className="animate-draw-lg" />
          </svg>
        )}

        {/* Start Date */}
        <div className="relative z-20 flex-1 flex items-center h-full group">
          <Calendar size={16} className={`absolute left-4 transition-colors pointer-events-none ${isCustomActive ? 'text-[#301d55]' : 'text-slate-400'}`} />
          <input 
            type="date" min={minDate} max={today} value={filters.start_date || ''}
            onChange={(e) => setFilters({...filters, start_date: e.target.value})}
            onClick={openPicker}
            className={`relative z-30 h-full w-full bg-transparent pl-11 pr-2 text-[11px] font-black uppercase outline-none cursor-pointer transition-all
              ${isCustomActive ? 'text-[#301d55]' : 'text-slate-500'}`}
          />
        </div>
        
        <span className={`relative z-20 font-black text-[12px] opacity-30 ${isCustomActive ? 'text-[#301d55]' : 'text-slate-400'}`}>/</span>
        
        {/* End Date */}
        <div className="relative z-20 flex-1 flex items-center h-full group">
          <Calendar size={16} className={`absolute left-4 transition-colors pointer-events-none ${isCustomActive ? 'text-[#301d55]' : 'text-slate-400'}`} />
          <input 
            type="date" min={filters.start_date || minDate} max={today} value={filters.end_date || ''}
            onChange={(e) => setFilters({...filters, end_date: e.target.value})}
            onClick={openPicker}
            className={`relative z-30 h-full w-full bg-transparent pl-11 pr-2 text-[11px] font-black uppercase outline-none cursor-pointer transition-all
              ${isCustomActive ? 'text-[#301d55]' : 'text-slate-500'}`}
          />
        </div>
      </div>

    </div>
  );
});

// --- ОСНОВНОЙ КОМПОНЕНТ ---
export const DashboardFilters = memo(({
  filters, setFilters, employees, insurances, stages, isChief, minDate, showClientPhone = false,
}: {
  filters: StaffCaseFilters;
  setFilters: (filters: StaffCaseFilters) => void;
  employees: any[];
  insurances: any[];
  stages: any[];
  isChief: boolean;
  minDate: string;
  showClientPhone?: boolean;
}) => {
  
  const clear = () => setFilters(EMPTY_STAFF_CASE_FILTERS);
  const hasFilters = Boolean(filters.lawyer_id || filters.insurance_id || filters.stage_id || filters.client_phone || filters.start_date);

  return (
    // Главный контейнер двухэтажную сетку
    <div className="glass-pure flex flex-col gap-3 p-2.5 rounded-[32px] border border-white/40 shadow-sm transform-gpu backdrop-blur-md">
      
      {/* ПЕРВЫЙ ЭТАЖ */}
      <div className="flex flex-wrap items-center gap-3 w-full">
        <div className="flex items-center justify-center min-w-[52px] h-[52px] text-white rounded-[22px] shadow-lg shadow-violet-950/20" style={{ backgroundColor: inkViolet }}>
          <Filter size={20} strokeWidth={2.5} />
        </div>

        <FilterSelect icon={User} label="Юристы" value={filters.lawyer_id} options={employees} idKey="id" nameKey="name" onChange={(e: any) => setFilters({...filters, lawyer_id: e.target.value})} />
        <FilterSelect icon={ShieldCheck} label="Страховые" value={filters.insurance_id} options={insurances} idKey="id" nameKey="name" onChange={(e: any) => setFilters({...filters, insurance_id: e.target.value})} />
        <FilterSelect icon={Activity} label="Этапы" value={filters.stage_id} options={stages} idKey="stage_id" nameKey="name" onChange={(e: any) => setFilters({...filters, stage_id: e.target.value})} />
        {showClientPhone && (
          <FilterInput
            icon={Phone}
            value={filters.client_phone}
            placeholder="Телефон клиента"
            onChange={(e: any) => setFilters({ ...filters, client_phone: e.target.value })}
          />
        )}

        {/* Кнопка сброса живет на первом этаже */}
        {hasFilters && (
          <button 
            onClick={clear} 
            className="relative flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 min-w-[120px] h-[52px] text-rose-700 font-black uppercase text-[10px] tracking-widest rounded-[22px] overflow-hidden transition-all duration-500 hover:text-white group active:scale-95 transform-gpu ml-auto"
          >
            <div className="absolute inset-0 bg-rose-100/50 group-hover:bg-rose-700 transition-colors duration-500" />
            <X size={14} strokeWidth={3} className="relative z-10 group-hover:rotate-180 transition-transform duration-700" />
            <span className="relative z-10 hidden sm:block">Сбросить</span>
          </button>
        )}
      </div>

      {/* ВТОРОЙ ЭТАЖ */}
      {isChief && (
        <TimeRangeFilter filters={filters} setFilters={setFilters} minDate={minDate} />
      )}
    </div>
  );
});

export default DashboardFilters;
