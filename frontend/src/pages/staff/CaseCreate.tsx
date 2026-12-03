'use client'

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ChevronLeft, Save, AlertCircle, FilePlus, 
  Hash, Percent, Info 
} from 'lucide-react';

import { api } from '../../services/api';
import StaffLayout from '../../components/StaffLayout';

// ── ТВОЯ БАЗА ──
const CASE_TYPES = ['ДТП с пострадавшими', 'ДТП без пострадавших', 'Повреждение имущества', 'Угон', 'Стихийное бедствие', 'Другое'];

export default function CaseCreate() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    case_number: '', case_type: '', district: '', accident_location: '',
    accident_datetime: '', description: '', general_info: '', gai_info: '',
    service_percentage: '', case_status_id: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  // ──  ЛОГИКА (БЕЗОПАСНАЯ СБОРКА) ──
  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const body: any = { case_status_id: form.case_status_id };
      
      // аккуратный тримминг и проверку на пустоту
      if (form.case_number.trim()) body.case_number = form.case_number.trim();
      if (form.case_type) body.case_type = form.case_type;
      if (form.district.trim()) body.district = form.district.trim();
      if (form.accident_location.trim()) body.accident_location = form.accident_location.trim();
      if (form.accident_datetime) body.accident_datetime = new Date(form.accident_datetime).toISOString();
      if (form.description.trim()) body.description = form.description.trim();
      if (form.general_info.trim()) body.general_info = form.general_info.trim();
      if (form.gai_info.trim()) body.gai_info = form.gai_info.trim();
      if (form.service_percentage) body.service_percentage = parseFloat(form.service_percentage);

      const created = await api.post('/cases', body);
      nav(`/staff/cases/${created.case_id}`);
    } catch (e: any) {
      setError(e.message ?? 'Ошибка создания дела');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = `w-full px-5 py-4 bg-white border border-slate-200 rounded-[20px] text-sm font-bold text-slate-900 
                      focus:outline-none focus:border-[#301d55] focus:ring-4 focus:ring-[#301d55]/5 
                      transition-all placeholder:text-slate-300 placeholder:font-normal`;

  return (
    <StaffLayout>
      <div className="max-w-[900px] mx-auto space-y-8 pb-24">
        
        {/* КНОПКА НАЗАД */}
        <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
          <Link to="/staff/cases" className="inline-flex items-center gap-3 text-[10px] font-black text-slate-400 hover:text-[#301d55] uppercase tracking-[0.2em] transition-all group">
            <ChevronLeft size={16} strokeWidth={3} className="group-hover:-translate-x-1 transition-transform" /> 
            Назад к реестру
          </Link>
        </motion.div>

        {/* ГЛАВНАЯ КАРТОЧКА */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[40px] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden"
        >
          {/* HEADER */}
          <div className="px-12 py-10 border-b border-slate-50 bg-[#301d55] text-white flex items-center gap-6">
            <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-[22px] flex items-center justify-center shadow-inner">
              <FilePlus size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tighter uppercase italic leading-none">Новое дело</h2>
              <p className="text-[10px] font-bold text-violet-300 uppercase tracking-[0.2em] mt-3 opacity-70">Заполнение первичной документации</p>
            </div>
          </div>

          <div className="p-12 space-y-16">
            
            {/* РЕКВИЗИТЫ */}
            <section className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="h-5 w-1 bg-[#301d55] rounded-full" />
                <h3 className="text-xs font-black text-[#301d55] uppercase tracking-widest">Основные реквизиты</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <InputCell label="Номер производства" icon={Hash}>
                  <input className={`${inputStyle} pl-12 font-mono`} placeholder="2026-X" value={form.case_number} onChange={e => set('case_number', e.target.value)} />
                </InputCell>
                
                <InputCell label="Категория дела" icon={Info}>
                  <select className={`${inputStyle} appearance-none cursor-pointer`} value={form.case_type} onChange={e => set('case_type', e.target.value)}>
                    <option value="">Не выбрано</option>
                    {CASE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </InputCell>

                <InputCell label="Гонорар (%)" icon={Percent}>
                  <input type="number" step="0.1" className={`${inputStyle} pl-12`} placeholder="15.0" value={form.service_percentage} onChange={e => set('service_percentage', e.target.value)} />
                </InputCell>
              </div>
            </section>

            {/* ОБСТОЯТЕЛЬСТВА */}
            <section className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="h-5 w-1 bg-[#301d55] rounded-full" />
                <h3 className="text-xs font-black text-[#301d55] uppercase tracking-widest">Обстоятельства</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <InputCell label="Район / Город">
                  <input className={inputStyle} placeholder="Алмалинский" value={form.district} onChange={e => set('district', e.target.value)} />
                </InputCell>
                <InputCell label="Точный адрес / Локация">
                  <input className={inputStyle} placeholder="Перекресток..." value={form.accident_location} onChange={e => set('accident_location', e.target.value)} />
                </InputCell>
                <InputCell label="Дата и время">
                  <input type="datetime-local" className={`${inputStyle} font-mono`} value={form.accident_datetime} onChange={e => set('accident_datetime', e.target.value)} />
                </InputCell>
              </div>
            </section>

            {/* ОПИСАНИЯ */}
            <section className="space-y-8">
              <div className="flex items-center gap-3">
                <div className="h-5 w-1 bg-[#301d55] rounded-full" />
                <h3 className="text-xs font-black text-[#301d55] uppercase tracking-widest">Описание и заметки</h3>
              </div>
              
              <div className="space-y-8">
                <InputCell label="Суть обращения и требования клиента">
                  <textarea className={`${inputStyle} min-h-[120px] resize-none py-4`} placeholder="Подробное описание ситуации..." value={form.description} onChange={e => set('description', e.target.value)} />
                </InputCell>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <InputCell label="Внутренние примечания">
                    <textarea className={`${inputStyle} min-h-[100px] resize-none py-4`} placeholder="Техническая информация..." value={form.general_info} onChange={e => set('general_info', e.target.value)} />
                  </InputCell>
                  <InputCell label="Сведения ГАИ / Полиции">
                    <textarea className={`${inputStyle} min-h-[100px] resize-none py-4`} placeholder="Протоколы, данные сотрудников..." value={form.gai_info} onChange={e => set('gai_info', e.target.value)} />
                  </InputCell>
                </div>
              </div>
            </section>

            {/* ERROR ALERT */}
            {error && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-5 bg-rose-50 border border-rose-100 rounded-[24px] flex items-center gap-4 text-rose-600">
                <AlertCircle size={20} />
                <span className="text-xs font-black uppercase tracking-widest">{error}</span>
              </motion.div>
            )}

            {/* ACTIONS */}
            <div className="flex flex-col sm:flex-row gap-4 pt-10 border-t border-slate-50">
              <button 
                onClick={submit} disabled={loading}
                className="flex-[2] flex justify-center items-center gap-3 bg-[#301d55] text-white px-8 py-5 rounded-[24px] font-black text-xs uppercase tracking-[0.3em] shadow-xl hover:bg-black transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Save size={18} /> Открыть дело</>}
              </button>
              
              <Link to="/staff/cases" className="flex-1 flex justify-center items-center px-8 py-5 rounded-[24px] bg-slate-50 text-slate-400 font-black text-xs uppercase tracking-[0.2em] border border-slate-100 hover:text-[#301d55] transition-all">
                Отменить
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </StaffLayout>
  );
}

// ── МИНИ-ХЕЛПЕР ДЛЯ ВЕРСТКИ ──
function InputCell({ label, icon: Icon, children }: any) {
  return (
    <div className="space-y-3 group">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 group-focus-within:text-[#301d55] transition-colors">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-[#301d55] transition-colors" size={16} />}
        {children}
      </div>
    </div>
  );
}