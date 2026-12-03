'use client'

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../services/api';
import StaffLayout from '../../components/StaffLayout';
import { 
  UserPlus, Edit2, Trash2, Loader2, 
  Building, Check, X, Plus, ShieldCheck 
} from 'lucide-react';
import { getUserRoles } from '../../auth/roles';

// ── Константы и Стили ──
const ROLE_LABELS: Record<string, string> = { 
  chief: 'Руководитель', 
  lawyer: 'Юрист', 
  consultant: 'Консультант',
};

const ROLE_STYLES: Record<string, string> = {
  chief: 'bg-[#301d55] text-white border-transparent',
  lawyer: 'bg-blue-50 text-blue-700 border-blue-100',
  consultant: 'bg-emerald-50 text-emerald-700 border-emerald-100',
};

export default function UsersManage() {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [offices, setOffices] = useState<any[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [formData, setFormData] = useState({
    full_name: '', username: '', password: '', role: 'lawyer', office_id: '',
  });

  const [isOfficeModalOpen, setIsOfficeModalOpen] = useState(false);
  const [newOfficeName, setNewOfficeName] = useState('');
  const [editingOfficeId, setEditingOfficeId] = useState<number | null>(null);
  const [editingOfficeName, setEditingOfficeName] = useState('');

  const roles = getUserRoles();
  const isChief = roles.some(r => ['chief', 'admin'].includes(r));

  const fetchData = async () => {
    if (!isChief) return;
    try {
      const [staffRes, officeRes] = await Promise.all([
        api.get('/admin/staff'),
        api.get('/offices')
      ]);
      setStaffList(Array.isArray(staffRes) ? staffRes : staffRes.data || []);
      setOffices(Array.isArray(officeRes) ? officeRes : officeRes.data || []);
    } catch (err) { console.error("❌ Ошибка загрузки:", err); }
  };

  useEffect(() => { fetchData(); }, [isChief]);

  // ── Сотрудники ──
  const openCreateModal = () => {
    setEditingStaffId(null);
    setFormData({ full_name: '', username: '', password: '', role: 'lawyer', office_id: '' });
    setErrorMsg('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (staff: any) => {
    setEditingStaffId(staff.employee_id);
    setFormData({
      full_name: staff.full_name,
      username: staff.email || '',
      password: '', 
      role: staff.role,
      office_id: staff.office_id ? staff.office_id.toString() : '',
    });
    setErrorMsg('');
    setIsAddModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const payload = { ...formData, office_id: formData.office_id ? parseInt(formData.office_id) : null };
      if (editingStaffId) await api.put(`/employees/${editingStaffId}`, payload);
      else await api.post('/employees', payload);
      setIsAddModalOpen(false);
      fetchData();
    } catch (err: any) { 
      setErrorMsg(err.response?.data?.error || 'Ошибка при сохранении'); 
    } finally { setIsSubmitting(false); }
  };

  const handleDeleteStaff = async (id: number) => {
    if (!window.confirm("Уволить сотрудника? Это действие необратимо! 🚨")) return;
    try { await api.delete(`/employees/${id}`); fetchData(); }
    catch (err: any) { alert(err.response?.data?.error || "Ошибка удаления"); }
  };

  // ── Офисы 
  const handleAddOffice = async () => {
    if (!newOfficeName.trim()) return;
    try {
      await api.post('/offices', { name: newOfficeName });
      setNewOfficeName('');
      fetchData();
    } catch (err) { alert("Ошибка при добавлении офиса"); }
  };

  const handleUpdateOffice = async (id: number) => {
    if (!editingOfficeName.trim()) return;
    try {
      await api.put(`/offices/${id}`, { name: editingOfficeName });
      setEditingOfficeId(null);
      fetchData();
    } catch (err) { alert("Ошибка при обновлении офиса"); }
  };

  if (!isChief) return (
    <StaffLayout title="Доступ ограничен">
      <div className="flex flex-col items-center justify-center py-40">
        <div className="w-20 h-20 bg-rose-50 rounded-[28px] flex items-center justify-center mb-6">
          <ShieldCheck size={32} className="text-rose-500 opacity-40" />
        </div>
        <h2 className="text-xl font-black text-[#130a24] uppercase tracking-tighter">У вас нет прав доступа</h2>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Обратитесь к администратору системы</p>
      </div>
    </StaffLayout>
  );

  return (
    <StaffLayout>
      <div className="max-w-7xl mx-auto space-y-10 pb-32">
        
        {/* ВЕРХНЯЯ ПАНЕЛЬ */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pt-4">
          <div>
            <div className="flex items-center gap-2 mt-2">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-sm font-black uppercase tracking-widest text-[#130a24]">{staffList.length} активных сотрудников</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsOfficeModalOpen(true)}
              className="flex items-center gap-3 px-7 py-4 bg-white border border-[#130a24]/10 text-[#130a24] rounded-[20px] text-xs font-black uppercase tracking-[0.2em] hover:bg-slate-50 transition-all active:scale-95"
            >
              <Building size={14} /> Офисы
            </button>
            <button 
              onClick={openCreateModal}
              className="flex items-center gap-3 px-8 py-4 bg-[#301d55] text-white rounded-[20px] text-xs font-black uppercase tracking-[0.2em] hover:shadow-xl transition-all active:scale-95"
            >
              <UserPlus size={14} /> Добавить сотрудника
            </button>
          </div>
        </div>

        {/* ТАБЛИЦА */}
        <div className="bg-white rounded-[32px] border border-[#130a24]/5 shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50">
                <th className="px-10 py-6">Сотрудник</th>
                <th className="px-10 py-6">Полномочия</th>
                <th className="px-10 py-6">Локация</th>
                <th className="px-10 py-6 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {staffList.map((staff) => (
                <tr key={staff.employee_id} className="group hover:bg-slate-50/50 transition-all">
                  <td className="px-10 py-6">
                    <div className="flex items-center gap-4">
                      <div>
                        <div className="text-xs font-black text-[#130a24] uppercase">{staff.full_name}</div>
                        <div className="text-xs font-bold text-slate-400 mt-0.5">{staff.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-6">
                    <span className={`px-3 py-1.5 text-xs font-black uppercase tracking-widest border rounded-[10px] ${ROLE_STYLES[staff.role] ?? ROLE_STYLES.lawyer}`}>
                      {ROLE_LABELS[staff.role] ?? staff.role}
                    </span>
                  </td>
                  <td className="px-10 py-6">
                    <span className="text-[0.875rem] font-bold text-slate-600">
                      {offices.find(o => o.office_id === staff.office_id)?.name || 'Удаленно'}
                    </span>
                  </td>
                  <td className="px-10 py-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button onClick={() => openEditModal(staff)} className="p-2.5 text-slate-400 hover:text-[#130a24] bg-white border border-slate-100 rounded-xl transition-all">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDeleteStaff(staff.employee_id)} className="p-2.5 text-slate-400 hover:text-rose-600 bg-white border border-slate-100 rounded-xl transition-all">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── МОДАЛКА ОФИСОВ ── */}
        <AnimatePresence>
          {isOfficeModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsOfficeModalOpen(false)} className="absolute inset-0 bg-[#130a24]/60 backdrop-blur-md" />
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-[32px] w-full max-w-md shadow-2xl overflow-hidden">
                <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <h2 className="text-sm font-black text-[#130a24] tracking-widest uppercase">Управление офисами</h2>
                  <button onClick={() => setIsOfficeModalOpen(false)} className="text-slate-400 hover:text-[#130a24]"><X size={20} /></button>
                </div>
                <div className="p-8 space-y-6">
                  <div className="flex gap-2">
                    <input type="text" value={newOfficeName} onChange={e => setNewOfficeName(e.target.value)} placeholder="Новый офис" className="flex-1 bg-slate-50 border border-slate-100 text-[11px] font-bold rounded-xl px-4 py-3 outline-none focus:border-[#130a24]" />
                    <button onClick={handleAddOffice} className="bg-[#130a24] text-white px-4 rounded-xl hover:bg-black transition-all"><Plus size={18} /></button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {offices.map(off => (
                      <div key={off.office_id} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl transition-all">
                        {editingOfficeId === off.office_id ? (
                          <div className="flex items-center gap-2 w-full">
                            <input autoFocus value={editingOfficeName} onChange={e => setEditingOfficeName(e.target.value)} className="flex-1 bg-transparent border-b border-[#130a24] outline-none font-bold text-[11px] py-1" />
                            <button onClick={() => handleUpdateOffice(off.office_id)} className="text-emerald-600"><Check size={18} /></button>
                          </div>
                        ) : (
                          <>
                            <span className="text-[11px] font-black text-slate-700 uppercase">{off.name}</span>
                            <button onClick={() => { setEditingOfficeId(off.office_id); setEditingOfficeName(off.name); }} className="text-slate-300 hover:text-[#130a24]"><Edit2 size={14} /></button>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {/* ── МОДАЛКА СОТРУДНИКА ── */}
          {isAddModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddModalOpen(false)} className="absolute inset-0 bg-[#130a24]/80 backdrop-blur-xl" />
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="relative bg-white rounded-[40px] w-full max-w-xl shadow-2xl overflow-hidden">
                <div className="px-10 py-8 border-b border-slate-50 bg-[#130a24]/[0.02] flex items-center justify-between">
                   <h2 className="text-sm font-black text-[#130a24] tracking-widest uppercase">
                      {editingStaffId ? 'Редактировать данные' : 'Новый сотрудник'}
                   </h2>
                   <button onClick={() => setIsAddModalOpen(false)} className="text-slate-300 hover:text-[#130a24] transition-colors"><X size={24} /></button>
                </div>
                
                <form onSubmit={handleSaveEmployee} className="p-10 space-y-6">
                  {errorMsg && <div className="p-4 bg-rose-50 text-rose-700 text-[10px] font-black uppercase tracking-widest rounded-xl border border-rose-100 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-500" /> {errorMsg}
                  </div>}
                  
                  <div className="space-y-6">
                    <div>
                      <label className="block text-md font-black text-slate-400 uppercase tracking-widest mb-2">ФИО Сотрудника</label>
                      <input required value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full bg-slate-50 border-none text-md font-bold rounded-xl px-5 py-4 outline-none focus:ring-1 ring-[#130a24]/20 transition-all" />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-md font-black text-slate-400 uppercase tracking-widest mb-2">Логин (Email)</label>
                        <input required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full bg-slate-50 border-none text-md font-bold rounded-xl px-5 py-4 outline-none disabled:opacity-40" disabled={!!editingStaffId} />
                      </div>
                      <div>
                        <label className="block text-md font-black text-slate-400 uppercase tracking-widest mb-2">Пароль</label>
                        <input type="password" minLength={6} required={!editingStaffId} value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-slate-50 border-none text-md font-bold rounded-xl px-5 py-4 outline-none" placeholder={editingStaffId ? "••••••" : "От 6 символов"} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-md font-black text-slate-400 uppercase tracking-widest mb-2">Роль в системе</label>
                        <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full bg-slate-50 border-none text-md font-bold rounded-xl px-5 py-4 outline-none appearance-none">
                          <option value="lawyer">Юрист</option>
                          <option value="consultant">Консультант</option>
                          <option value="chief">Руководитель</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-md font-black text-slate-400 uppercase tracking-widest mb-2">Офис</label>
                        <select value={formData.office_id} onChange={e => setFormData({...formData, office_id: e.target.value})} className="w-full bg-slate-50 border-none text-md font-bold rounded-xl px-5 py-4 outline-none appearance-none">
                          <option value="">Удаленно</option>
                          {offices.map(off => <option key={off.office_id} value={off.office_id}>{off.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex gap-4 pt-8 border-t border-slate-50">
                    <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#130a24] transition-colors">Отмена</button>
                    <button type="submit" disabled={isSubmitting} className="flex-[2] bg-[#130a24] text-white font-black text-[10px] uppercase tracking-widest py-4 rounded-xl hover:bg-black transition-all flex justify-center items-center gap-2 active:scale-95">
                      {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Подтвердить'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </StaffLayout>
  );
}