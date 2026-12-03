'use client'

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Edit3, X, LayoutDashboard } from 'lucide-react';

import { api } from '../../../services/api';
import StaffLayout from '../../../components/StaffLayout';
import StatusBadge from '../../../components/StatusBadge';
import type { Case, StageUpdate, CaseDocument, LogEntry } from '../../../types';
import keycloak from '../../../keycloak';

// Импорт компонентов
import CaseInfo from './CaseInfo';
import CaseFiles from './CaseFiles';
import CaseHistory from './CaseHistory';
import CaseSidebar from './CaseSidebar';
import ClientCaseModal from './ClientCaseModal';
import FilePreviewModal from './FilePreviewModal';
import CaseParticipants, { type Participant } from './CaseParticipants';
import CaseLogs from './CaseLogs';
import { useDicts } from '../../../contexts/DictionaryContext';
import { CASE_STATUS_IDS, isArchivedCase, resolveCaseStatusKey } from '../../../cases/status-flow.js';
const EMPTY_CLIENT_FORM = { full_name: '', phone: '', iin: '', email: '', vehicle_info: '', vehicle_location: '', has_account: false };

// Форматтеры статические
const dateFormatter = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmt = (iso?: string | null) => !iso ? '—' : dateFormatter.format(new Date(iso));

const fmtDate = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
};

// варианты анимаций
const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.99 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 250, damping: 25 } }
} as const;

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isChief = useMemo(() => keycloak.hasRealmRole('chief'), []);

  // Контекст справочников
  const { dicts, ensureDicts } = useDicts();
  const { stages, insurances, offices, employees } = dicts;

  // --- DATA STATES ---
  const [cas, setCas] = useState<Case | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Case>>({});
  const [editLoading, setEditLoading] = useState(false);

  const [stageUpdates, setStageUpdates] = useState<StageUpdate[]>([]);
  const [docs, setDocs] = useState<CaseDocument[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Клиент
  const [client, setClient] = useState<any>(null);
  const [showClientModal, setShowClientModal] = useState(false);
  const [clientForm, setClientForm] = useState<any>(EMPTY_CLIENT_FORM);

  // Состояния для дочерних компонентов
  const [showLogs, setShowLogs] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [addStage, setAddStage] = useState(false);
  const [stageForm, setStageForm] = useState({ stage_id: '', event_date: '', note: '' });
  const [stageLoading, setStageLoading] = useState(false);

  // Файлы
  const [uploading, setUploading] = useState(false);
  const [uploadError] = useState('');
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [previewDoc, setPreviewDoc] = useState<CaseDocument | null>(null);
  const [zoom, setZoom] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Сайдбар
  const [newStatus, setNewStatus] = useState('');
  const [statusLoading, setStatusLoading] = useState(false);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // --- РЕАКТИВНАЯ ЗАГРУЗКА ---
  const load = useCallback(async () => {
    if (!id) return;
    try {
      await ensureDicts();
      const [c, su, d, part] = await Promise.allSettled([
        api.get(`/cases/${id}`),
        api.get(`/cases/${id}/stages`),
        api.get(`/cases/${id}/documents`),
        api.get(`/cases/${id}/participants`),
      ]);

      if (c.status === 'fulfilled') {
        const data = c.value as Case;
        setCas(data);
        setEditForm(data);
        if (data.client_id) {
          api.get(`/clients/${data.client_id}`)
            .then(cl => { setClient(cl); setClientForm(cl); })
            .catch(() => console.warn('Клиент не найден'));
        }
      }
      if (su.status === 'fulfilled') setStageUpdates(Array.isArray(su.value) ? su.value : []);
      if (d.status === 'fulfilled') setDocs(Array.isArray(d.value) ? d.value : []);
      if (part.status === 'fulfilled') setParticipants(Array.isArray(part.value) ? part.value : []);
    } finally {
      setLoading(false);
    }
  }, [id, ensureDicts]);

  useEffect(() => { load(); }, [load]);

  const insName = useMemo(() => 
    insurances?.find(i => i.id === cas?.insurance_company_id)?.name
  , [insurances, cas?.insurance_company_id]);

  // --- HANDLERS ---
  const toggleLogs = useCallback(async () => {
    if (showLogs) return setShowLogs(false);
    if (logs.length > 0) return setShowLogs(true);
    setLogsLoading(true);
    try {
      const lg = await api.get(`/cases/${id}/logs`);
      setLogs(Array.isArray(lg) ? lg : []);
      setShowLogs(true);
    } finally { setLogsLoading(false); }
  }, [showLogs, logs.length, id]);

  const saveEdit = useCallback(async () => {
    setEditLoading(true);
    try {
      const body = { ...editForm } as any;
      ['office_name', 'created_at', 'updated_at', 'case_id'].forEach(k => delete body[k]);

      if (body.service_percentage !== undefined) {
        body.service_percentage = body.service_percentage === "" || body.service_percentage === null ? null : Number(body.service_percentage);
      }
      if (cas && body.accident_datetime === cas.accident_datetime) {
        delete body.accident_datetime;
      } else if (body.accident_datetime) {
        body.accident_datetime = new Date(body.accident_datetime).toISOString(); 
      }

      await api.put(`/cases/${id}`, body);
      setEditing(false); 
      await load();
    } catch (e: any) { alert(e.message); } 
    finally { setEditLoading(false); }
  }, [editForm, cas, id, load]);

  // (Остальные методы саппорта)
  const saveStatus = async () => { if (!newStatus) return; setStatusLoading(true); try { await api.patch(`/cases/${id}/status`, { case_status_id: parseInt(newStatus) }); setNewStatus(''); await load(); } finally { setStatusLoading(false); } };
  const archiveCase = async () => { if (!cas || isArchivedCase(cas.case_status_id)) return; if (!window.confirm('В архив?')) return; setArchiveLoading(true); try { await api.patch(`/cases/${id}/status`, { case_status_id: CASE_STATUS_IDS.archived }); await load(); } finally { setArchiveLoading(false); } };
  const deleteArchivedCase = async () => { if (!cas || !isArchivedCase(cas.case_status_id)) return; if (!window.confirm('Удалить?')) return; setDeleteLoading(true); try { await api.delete(`/cases/${id}`); navigate('/staff/cases'); } finally { setDeleteLoading(false); } };
  const addStageUpdate = async () => { if (!stageForm.stage_id) return; setStageLoading(true); try { const body: any = { stage_id: parseInt(stageForm.stage_id) }; if (stageForm.event_date) body.event_date = new Date(stageForm.event_date).toISOString(); if (stageForm.note.trim()) body.note = stageForm.note.trim(); await api.post(`/cases/${id}/stages`, body); setStageForm({ stage_id: '', event_date: '', note: '' }); setAddStage(false); await load(); } finally { setStageLoading(false); } };
  const updateStageUpdate = async (updateId: number) => { if (!stageForm.stage_id) return; setStageLoading(true); try { const body: any = { stage_id: parseInt(stageForm.stage_id) }; if (stageForm.event_date) body.event_date = new Date(stageForm.event_date).toISOString(); if (stageForm.note.trim()) body.note = stageForm.note.trim(); await api.put(`/cases/${id}/stages/${updateId}`, body); setStageForm({ stage_id: '', event_date: '', note: '' }); setAddStage(false); await load(); } finally { setStageLoading(false); } };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { const file = e.target.files?.[0]; if (!file) return; setUploading(true); try { await api.uploadFile(`/cases/${id}/documents`, file); await load(); } finally { setUploading(false); e.target.value = ''; } };
  const handleDeleteFile = async (docId: number) => { if (!window.confirm('Удалить файл?')) return; setIsDeleting(docId); try { await api.delete(`/cases/${id}/documents/${docId}`); await load(); } finally { setIsDeleting(null); } };
  const openPreview = (idx: number) => { setCurrentIndex(idx); setZoom(1); setPreviewDoc(docs[idx]); };

  if (loading) return (
    <StaffLayout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="w-10 h-10 border-4 border-[#301d55] border-t-transparent rounded-full" />
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Синхронизация...</span>
      </div>
    </StaffLayout>
  );

  if (!cas) return <StaffLayout><div className="flex flex-col items-center justify-center min-h-[60vh]">404 Not Found</div></StaffLayout>;

  return (
    <StaffLayout>
      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-24 transform-gpu">
        
        {/* ХЕДЕР */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pt-8">
          <div className="space-y-5">
            <Link to="/staff/cases" className="group inline-flex items-center gap-3 text-xs font-black text-slate-400 uppercase tracking-widest hover:text-[#301d55] transition-all">
              <div className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center group-hover:scale-110 transition-transform"><ChevronLeft size={14} /></div>
              Назад в реестр
            </Link>
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-[#301d55] rounded-[22px] flex items-center justify-center text-white shadow-xl shadow-violet-900/20"><LayoutDashboard size={28} /></div>
              <div>
                <div className="flex items-center gap-4">
                  <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">{cas.case_number || `КЕЙС #${cas.case_id}`}</h1>
                  <StatusBadge status={resolveCaseStatusKey(cas.case_status_id)} />
                </div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Обновлено: {fmt(cas.updated_at)}</p>
              </div>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setEditing(!editing)}
            className={`flex items-center gap-3 px-8 py-4 rounded-[22px] font-black text-[11px] uppercase tracking-[0.2em] transition-all duration-300 border-2 ${
              editing 
                ? 'bg-rose-50 border-rose-100 text-rose-600 shadow-lg shadow-rose-500/10 hover:bg-rose-100' 
                : 'bg-white border-slate-100 text-[#301d55] shadow-xl shadow-slate-200/40 hover:border-[#301d55]/20 hover:bg-slate-50'
            }`}
          >
            {editing ? <><X size={16} strokeWidth={3} /> Отменить</> : <><Edit3 size={16} strokeWidth={3} /> Редактировать</>}
          </motion.button>
        </div>

        {/* ГЛАВНЫЙ ГРИД */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <motion.div variants={containerVariants} initial="hidden" animate="show" className="lg:col-span-8 space-y-8">
            
            <motion.div variants={itemVariants} layout>
              <CaseInfo
                cas={cas} editing={editing} editForm={editForm} setEditForm={setEditForm}
                saveEdit={saveEdit} editLoading={editLoading} client={client}
                setShowClientModal={setShowClientModal} insName={insName}
                insurances={insurances} fmt={fmt} fmtDate={fmtDate}
              />
            </motion.div>

            <motion.div variants={itemVariants} layout>
              <CaseParticipants caseId={id!} participants={participants} load={load} />
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <motion.div variants={itemVariants} layout>
                <CaseFiles
                  docs={docs} uploading={uploading} uploadError={uploadError} isDeleting={isDeleting}
                  handleFileUpload={handleFileUpload} handleDeleteFile={handleDeleteFile} openPreview={openPreview}
                />
              </motion.div>
              <motion.div variants={itemVariants} layout>
                <CaseHistory
                  stages={stages} stageUpdates={stageUpdates} addStage={addStage} setAddStage={setAddStage}
                  stageForm={stageForm} setStageForm={setStageForm} addStageUpdate={addStageUpdate}
                  updateStageUpdate={updateStageUpdate} stageLoading={stageLoading} fmt={fmt}
                />
              </motion.div>
            </div>

            {/* ЛОГИ */}
            <motion.div variants={itemVariants} className="space-y-4">
              <button onClick={toggleLogs} className="w-full p-6 bg-white rounded-[24px] border-2 border-slate-50 flex justify-between items-center group hover:border-[#301d55]/10 transition-all">
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 group-hover:text-[#301d55] transition-colors"><LayoutDashboard size={18} /></div>
                   <div className="text-left"><h3 className="text-[11px] font-black uppercase tracking-widest text-slate-900">История активности</h3></div>
                </div>
                {logsLoading ? <div className="w-5 h-5 border-2 border-[#301d55] border-t-transparent rounded-full animate-spin" /> : <ChevronLeft size={20} className={`text-slate-300 transition-transform ${showLogs ? '-rotate-90' : ''}`} />}
              </button>
              <AnimatePresence>
                {showLogs && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <CaseLogs logs={logs} fmt={fmt} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>

          {/* САЙДБАР */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-4 space-y-8 lg:sticky lg:top-8">
            <CaseSidebar
              cas={cas} offices={offices} employees={employees} isChief={isChief}
              newStatus={newStatus} setNewStatus={setNewStatus} saveStatus={saveStatus} statusLoading={statusLoading}
              fmt={fmt} load={load} archiveCase={archiveCase} archiveLoading={archiveLoading}
              deleteArchivedCase={deleteArchivedCase} deleteLoading={deleteLoading}
            />
          </motion.div>
        </div>
      </div>

      {/* МОДАЛКИ */}
      <AnimatePresence>
{showClientModal && id && (
  <ClientCaseModal 
    id={id} 
    cas={cas} 
    clientForm={clientForm} 
    setClientForm={setClientForm} 
    setShowClientModal={setShowClientModal} 
    load={load} 
    participants={participants} 
  />
)}        {previewDoc && <FilePreviewModal docs={docs} previewDoc={previewDoc} currentIndex={currentIndex} zoom={zoom} setZoom={setZoom} setPreviewDoc={setPreviewDoc} openPreview={openPreview} handlePrev={() => openPreview((currentIndex - 1 + docs.length) % docs.length)} handleNext={() => openPreview((currentIndex + 1) % docs.length)} forceDownload={async (url) => window.open(url, '_blank')} handleDeleteFile={handleDeleteFile} />}
      </AnimatePresence>
    </StaffLayout>
  );
}
