'use client'

import { useState, memo, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, Plus, Save, Trash2, ChevronDown, Car, Phone, 
  User, CreditCard, X, ShieldAlert, ShieldCheck, Mail, Loader2 
} from 'lucide-react';
import { api } from '../../../services/api';

// --- СТАТИКА ---
export interface Participant {
  participant_id: number;
  case_id: number;
  client_id?: number;
  participant_order: string;
  participant_status: string; 
  full_name?: string;
  iin?: string;
  email?: string;
  owner_name?: string;
  vehicle_info?: string;
  vehicle_location?: string; 
  contact_phone?: string;
}

interface Props {
  caseId: string | number;
  participants?: Participant[];
  load: () => Promise<void>;
}

const EMPTY_FORM = {
  client_id: undefined as number | undefined,
  participant_order: 'ПЕРВЫЙ',
  participant_status: 'ВИНОВНИК',
  full_name: '',
  iin: '',
  email: '',
  owner_name: '',
  vehicle_info: '',
  vehicle_location: '',
  contact_phone: '',
};

const accordionVariants = {
  hidden: { opacity: 0, height: 0 },
  show: { opacity: 1, height: "auto", transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2 } }
} as const;

const inputStyle = `w-full px-5 py-4 bg-white border border-slate-200 rounded-[22px] text-[12px] font-bold text-slate-900 
                    focus:outline-none focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 transition-all placeholder:text-slate-300`;

const labelStyle = "block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 mb-3 group-focus-within:text-[#301d55] transition-colors";

// ---  ВСПОМОГАТЕЛЬНЫЕ КОМПОНЕНТЫ ---
const InputCell = memo(({ label, icon: Icon, children }: any) => (
  <div className="space-y-1 group">
    <label className={labelStyle}>{label}</label>
    <div className="relative transform-gpu transition-all focus-within:scale-[1.01]">
      {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors z-10" size={16} />}
      {children}
    </div>
  </div>
));

// --- КАРТОЧКА УЧАСТНИКА  ---
const ParticipantCard = memo(({ p, caseId, load }: { p: Participant; caseId: string | number; load: () => Promise<void> }) => {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  const [form, setForm] = useState({ ...p, full_name: p.full_name ?? '', iin: p.iin ?? '', email: p.email ?? '', owner_name: p.owner_name ?? '', vehicle_info: p.vehicle_info ?? '', vehicle_location: p.vehicle_location ?? '', contact_phone: p.contact_phone ?? '' });

  const isGuilty = p.participant_status === 'ВИНОВНИК';

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await api.post(`/cases/${caseId}/participants`, form);
      setEditing(false);
      await load();
    } catch (e: any) { alert(e.message); } 
    finally { setSaving(false); }
  }, [caseId, form, load]);

  const del = useCallback(async () => {
    if (!window.confirm('Удалить участника?')) return;
    setDeleting(true);
    try {
      await api.delete(`/cases/${caseId}/participants/${p.participant_id}`);
      await load();
    } catch (e: any) { alert(e.message); } 
    finally { setDeleting(false); }
  }, [caseId, p.participant_id, load]);

  return (
    <motion.div layout className={`rounded-[32px] border transition-all duration-500 overflow-hidden ${expanded ? 'shadow-2xl bg-white border-slate-200' : 'bg-slate-50/50 border-slate-100 hover:border-slate-300'}`}>
      <div className="flex items-center justify-between px-8 py-5 cursor-pointer group" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-5">
          <div className={`w-12 h-12 rounded-[18px] flex items-center justify-center shadow-inner ${isGuilty ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}`}>
            {isGuilty ? <ShieldAlert size={20} /> : <ShieldCheck size={20} />}
          </div>
          <div>
            <span className={`block text-[9px] font-black uppercase tracking-widest mb-1 ${isGuilty ? 'text-rose-500' : 'text-emerald-500'}`}>{p.participant_status}</span>
            <span className="text-[15px] font-black text-slate-900 uppercase tracking-tight group-hover:text-[#301d55] transition-colors">{p.full_name || 'Не заполнено'}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={e => { e.stopPropagation(); del(); }} className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-rose-600 rounded-xl transition-all">
            {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          </button>
          <div className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${expanded ? 'bg-[#301d55] text-white rotate-180' : 'bg-slate-100 text-slate-400'}`}>
            <ChevronDown size={14} strokeWidth={3} />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div variants={accordionVariants} initial="hidden" animate="show" exit="exit">
            <div className="px-8 pb-8">
              <div className="h-px bg-slate-100 mb-6" />
              {editing ? (
                <div className="space-y-6 bg-slate-50/50 p-8 rounded-[28px] border border-slate-100">
                  <div className="flex flex-col gap-6">
                    <InputCell label="ФИО водителя" icon={User}><input className={inputStyle + " pl-12"} value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} /></InputCell>
                    <InputCell label="ИИН" icon={CreditCard}><input className={inputStyle + " pl-12"} value={form.iin} onChange={e => setForm(f => ({ ...f, iin: e.target.value }))} /></InputCell>
                    <InputCell label="Телефон" icon={Phone}><input className={inputStyle + " pl-12"} value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} /></InputCell>
                    <InputCell label="Марка и модель авто" icon={Car}><input className={inputStyle + " pl-12"} value={form.vehicle_info} onChange={e => setForm(f => ({ ...f, vehicle_info: e.target.value }))} /></InputCell>
                    <InputCell label="Гос. номер" icon={Car}><input className={inputStyle + " pl-12"} value={form.vehicle_location} onChange={e => setForm(f => ({ ...f, vehicle_location: e.target.value }))} /></InputCell>
                  </div>
                  <div className="flex gap-4 pt-4">
                    <button onClick={save} className="flex-1 bg-[#301d55] text-white py-4 rounded-[20px] text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
                      {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Сохранить
                    </button>
                    <button onClick={() => setEditing(false)} className="px-8 py-4 bg-white border border-slate-200 text-slate-400 rounded-[20px] text-[10px] font-black uppercase tracking-widest">Отмена</button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-8 gap-x-10">
                  {[
                    { label: 'Водитель', value: p.full_name, icon: User },
                    { label: 'ИИН', value: p.iin, icon: CreditCard },
                    { label: 'Email', value: p.email, icon: Mail },
                    { label: 'Владелец ТС', value: p.owner_name, icon: User },
                    { label: 'Телефон', value: p.contact_phone, icon: Phone },
                    { label: 'Автомобиль', value: p.vehicle_info, icon: Car },
                    { label: 'Гос. номер', value: p.vehicle_location, icon: Car },
                  ].map((row, i) => (
                    <div key={i} className="group">
                      <div className="flex items-center gap-2 text-slate-300 group-hover:text-[#301d55] transition-colors mb-2">
                        {row.icon && <row.icon size={12} strokeWidth={2.5} />}
                        <span className="text-[9px] font-black uppercase tracking-widest">{row.label}</span>
                      </div>
                      <span className="text-[14px] font-black text-slate-800 uppercase tracking-tight">{row.value || '—'}</span>
                    </div>
                  ))}
                  <button onClick={() => setEditing(true)} className="sm:col-span-2 py-4 bg-slate-50 text-[#301d55] rounded-[22px] text-[10px] font-black uppercase tracking-widest hover:bg-[#301d55] hover:text-white transition-all">Редактировать досье</button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

// ---  ГЛАВНЫЙ КОМПОНЕНТ ---
export default function CaseParticipants({ caseId, participants = [], load }: Props) {
  const [adding, setAdding] = useState<'ВИНОВНИК' | 'ПОТЕРПЕВШИЙ' | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const hasGuilty = useMemo(() => participants.some((p: Participant) => p.participant_status === 'ВИНОВНИК'), [participants]);
  const hasVictim = useMemo(() => participants.some((p: Participant) => p.participant_status === 'ПОТЕРПЕВШИЙ'), [participants]);

  const openAdd = useCallback((status: 'ВИНОВНИК' | 'ПОТЕРПЕВШИЙ') => {
    setForm({ ...EMPTY_FORM, participant_status: status, participant_order: status === 'ВИНОВНИК' ? 'ПЕРВЫЙ' : 'ВТОРОЙ' });
    setAdding(status);
  }, []);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await api.post(`/cases/${caseId}/participants`, form);
      setAdding(null);
      await load();
    } catch (e: any) { alert(e.message); } 
    finally { setSaving(false); }
  }, [caseId, form, load]);

  return (
    <div className="bg-white rounded-[40px] border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden transform-gpu">
      {/* Header */}
      <div className="px-10 py-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-4">
          <div className="p-2 bg-[#301d55] rounded-xl text-white shadow-lg shadow-violet-900/20">
            <Users size={18} strokeWidth={2.5} />
          </div>
          Стороны дела
        </h3>
        <div className="flex gap-2">
          {!hasGuilty && !adding && <button onClick={() => openAdd('ВИНОВНИК')} className="px-5 py-2.5 bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-rose-600 hover:text-white transition-all shadow-sm">+ Виновник</button>}
          {!hasVictim && !adding && <button onClick={() => openAdd('ПОТЕРПЕВШИЙ')} className="px-5 py-2.5 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm">+ Потерпевший</button>}
        </div>
      </div>

      <div className="p-10 space-y-4 bg-slate-50/20">
        <AnimatePresence mode="popLayout">
          {participants.length === 0 && !adding ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-12 flex flex-col items-center justify-center opacity-40">
              <Users size={32} className="mb-4" />
              <span className="text-[10px] font-black uppercase tracking-widest text-[#301d55]">Пустое досье</span>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {participants.map((p: Participant) => <ParticipantCard key={p.participant_id} p={p} caseId={caseId} load={load} />)}
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {adding && (
            <motion.div variants={accordionVariants} initial="hidden" animate="show" exit="exit" className="rounded-[32px] border-2 border-dashed border-slate-200 bg-white p-8 space-y-8 shadow-inner">
              <div className="flex justify-between items-center">
                <div className={`text-[12px] font-black uppercase tracking-widest flex items-center gap-3 ${adding === 'ВИНОВНИК' ? 'text-rose-600' : 'text-emerald-600'}`}>
                   <div className={`p-2 rounded-xl ${adding === 'ВИНОВНИК' ? 'bg-rose-100' : 'bg-emerald-100'}`}><Plus size={16} strokeWidth={3} /></div>
                   Регистрация {adding.toLowerCase()}а
                </div>
                <button onClick={() => setAdding(null)} className="p-2 text-slate-300 hover:text-slate-900 transition-colors"><X size={20} /></button>
              </div>

              {/* ПОЛНОЕ ДОСЬЕ ПРИ СОЗДАНИИ */}
              <div className="flex flex-col gap-6">
                <InputCell label="ФИО водителя" icon={User}><input className={inputStyle + " pl-12"} value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Иванов Иван Иванович" /></InputCell>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <InputCell label="ИИН" icon={CreditCard}><input className={inputStyle + " pl-12"} value={form.iin} onChange={e => setForm(f => ({ ...f, iin: e.target.value }))} placeholder="12 цифр" /></InputCell>
                  <InputCell label="Email" icon={Mail}><input className={inputStyle + " pl-12"} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="mail@example.kz" /></InputCell>
                </div>

                <InputCell label="ФИО владельца ТС (как в техпаспорте)" icon={User}><input className={inputStyle + " pl-12"} value={form.owner_name} onChange={e => setForm(f => ({ ...f, owner_name: e.target.value }))} placeholder="Оставьте пустым, если совпадает с водителем" /></InputCell>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <InputCell label="Телефон" icon={Phone}><input className={inputStyle + " pl-12"} value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} placeholder="+7 707..." /></InputCell>
                  <InputCell label="Гос. номер" icon={Car}><input className={inputStyle + " pl-12"} value={form.vehicle_location} onChange={e => setForm(f => ({ ...f, vehicle_location: e.target.value }))} placeholder="001 AAA 01" /></InputCell>
                </div>

                <InputCell label="Марка и модель авто" icon={Car}><input className={inputStyle + " pl-12"} value={form.vehicle_info} onChange={e => setForm(f => ({ ...f, vehicle_info: e.target.value }))} placeholder="Напр: Toyota Camry 70" /></InputCell>
              </div>

              <div className="flex gap-4">
                <button onClick={save} disabled={saving} className="flex-1 bg-[#301d55] text-white py-5 rounded-[22px] text-[11px] font-black uppercase tracking-[0.3em] shadow-xl shadow-violet-900/20">
                  {saving ? 'Создание...' : `Зарегистрировать ${adding.toLowerCase()}а`}
                </button>
                <button onClick={() => setAdding(null)} className="px-8 py-5 bg-white border border-slate-200 text-slate-500 rounded-[22px] text-[10px] font-black uppercase tracking-widest hover:border-slate-900 transition-all">Отмена</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}