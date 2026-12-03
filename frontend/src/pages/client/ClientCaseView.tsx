import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  Upload,
  User,
} from 'lucide-react';
import ClientHeader from '../../components/ClientHeader';
import StatusBadge from '../../components/StatusBadge';
import { resolveCaseStatusKey } from '../../cases/status-flow.js';
import { api } from '../../services/api';

interface CaseDetail {
  case_id: number;
  case_number?: string | null;
  service_percentage?: number | null;
  district?: string | null;
  case_type?: string | null;
  accident_location?: string | null;
  accident_datetime?: string | null;
  case_status_id: number;
  case_status_name?: string;
  participant_status?: string;
  insurance_name: string;
  lawyer_name: string;
  office_name?: string;
  gai_info?: string | null;
  general_info?: string | null;
  description?: string | null;
  created_at: string;
  updated_at: string;
}

interface Stage {
  stage_name: string;
  event_date?: string;
  note?: string;
  created_at: string;
}

interface ApiDoc {
  id: number;
  original_filename: string;
  size_bytes: number;
  uploader_type?: 'staff' | 'client';
  uploaded_by_name?: string;
  uploaded_at?: string;
  created_at?: string;
  download_url?: string;
}

interface Doc {
  id: number;
  original_filename: string;
  size_bytes: number;
  uploader_type?: 'staff' | 'client';
  uploaded_by_name?: string;
  created_at: string;
  download_url?: string;
}

type TabKey = 'overview' | 'stages' | 'documents';

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Обзор' },
  { key: 'stages', label: 'Этапы' },
  { key: 'documents', label: 'Документы' },
];

function participantRoleLabel(status?: string) {
  if (status === 'ПОТЕРПЕВШИЙ' || status === 'РџРћРўР•Р РџР•Р’РЁРР™') return 'Потерпевший';
  if (status === 'ВИНОВНИК' || status === 'Р’РРќРћР’РќРРљ') return 'Виновник';
  return '';
}

function formatDate(iso?: string | null) {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(iso));
}

function formatDateTime(iso?: string | null) {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} КБ`;
  return `${(bytes / 1048576).toFixed(1)} МБ`;
}

function normalizeDocs(value: unknown): Doc[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is ApiDoc => typeof item === 'object' && item !== null && 'id' in item)
    .map((item) => ({
      id: item.id,
      original_filename: item.original_filename,
      size_bytes: item.size_bytes,
      uploader_type: item.uploader_type,
      uploaded_by_name: item.uploaded_by_name,
      created_at: item.uploaded_at ?? item.created_at ?? '',
      download_url: item.download_url,
    }));
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value?: string | null }) {
  if (!value) return null;

  return (
    <div className="flex items-start gap-3 border-b border-slate-50 py-3 last:border-0">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Icon size={14} />
      </div>
      <div className="min-w-0">
        <div className="mb-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</div>
        <div className="whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-800">{value}</div>
      </div>
    </div>
  );
}

function TextBlock({ title, value }: { title: string; value?: string | null }) {
  if (!value?.trim()) return null;

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <h2 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-slate-400">{title}</h2>
      <div className="whitespace-pre-wrap text-sm font-medium leading-6 text-slate-700">{value}</div>
    </section>
  );
}

export default function ClientCaseView() {
  const { id } = useParams<{ id: string }>();
  const fileRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [cas, setCas] = useState<CaseDetail | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);

  const role = useMemo(() => participantRoleLabel(cas?.participant_status), [cas?.participant_status]);

  const loadDocs = useCallback(async () => {
    if (!id) return;
    const data = await api.get(`/cases/${id}/documents`);
    setDocs(normalizeDocs(data));
  }, [id]);

  useEffect(() => {
    if (!id) return;

    Promise.all([api.get(`/me/cases/${id}`), api.get(`/cases/${id}/documents`)])
      .then(([caseData, docsData]) => {
        const payload = caseData as { case?: CaseDetail; stages?: Stage[] };
        setCas(payload.case ?? null);
        setStages(Array.isArray(payload.stages) ? payload.stages : []);
        setDocs(normalizeDocs(docsData));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (!selected.length) return;

    setUploading(true);
    setUploadError('');
    setUploadSuccess(false);
    try {
      for (const file of selected) {
        await api.uploadFile(`/cases/${id}/documents`, file);
      }
      await loadDocs();
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (error: any) {
      setUploadError(error.message ?? 'Ошибка загрузки');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDownload = async (doc: Doc) => {
    setDownloading(doc.id);
    try {
      let url = doc.download_url;
      if (!url) {
        const data = await api.get(`/cases/${id}/documents`);
        url = normalizeDocs(data).find((item) => item.id === doc.id)?.download_url;
      }

      if (!url) {
        throw new Error('Не удалось получить ссылку на документ');
      }

      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error: any) {
      alert(`Ошибка скачивания: ${error.message}`);
    } finally {
      setDownloading(null);
    }
  };

  const uploaderLabel = (doc: Doc) => (doc.uploader_type === 'client' ? 'Клиент' : 'Юрист');
  const uploaderBadge = (doc: Doc) =>
    doc.uploader_type === 'client'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : 'border-blue-200 bg-blue-50 text-blue-700';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 size={28} className="animate-spin text-blue-500" />
      </div>
    );
  }

  if (!cas) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
        <AlertCircle size={34} className="text-slate-300" />
        <p className="font-bold text-slate-500">Дело не найдено</p>
        <Link to="/client/cabinet" className="text-sm font-bold text-blue-600 hover:underline">
          Вернуться в кабинет
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(5rem+env(safe-area-inset-bottom))] text-slate-900 md:pb-10">
      <ClientHeader />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-5">
          <Link to="/client/cabinet" className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:underline">
            <ArrowLeft size={15} />
            Мои дела
          </Link>
        </div>

        <section className="mb-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-normal text-slate-900 sm:text-3xl">
                  {cas.case_number ? `Дело №${cas.case_number}` : `Дело #${cas.case_id}`}
                </h1>
                <StatusBadge status={resolveCaseStatusKey(cas.case_status_id)} />
                {role && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-600">
                    {role}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm font-medium text-slate-500">Обновлено: {formatDateTime(cas.updated_at)}</p>
            </div>

            <label
              className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-sm font-black uppercase tracking-[0.14em] transition ${
                uploading ? 'bg-slate-100 text-slate-400' : 'bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700'
              }`}
            >
              {uploading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Загрузка...
                </>
              ) : (
                <>
                  <Upload size={17} />
                  Добавить файлы
                </>
              )}
              <input
                ref={fileRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx"
                className="hidden"
                onChange={handleUpload}
                disabled={uploading}
              />
            </label>
          </div>

          {(uploadSuccess || uploadError) && (
            <div className="mt-4">
              {uploadSuccess && (
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                  <CheckCircle2 size={16} />
                  Файлы успешно загружены
                </div>
              )}
              {uploadError && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                  <AlertCircle size={16} />
                  {uploadError}
                </div>
              )}
            </div>
          )}
        </section>

        <div className="sticky top-[68px] z-30 mb-5 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-sm backdrop-blur md:static">
          <div className="grid grid-cols-3 gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-10 rounded-xl text-xs font-black uppercase tracking-[0.12em] transition ${
                  activeTab === tab.key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'overview' && (
          <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-slate-400">Информация о деле</h2>
              <InfoRow icon={Info} label="Статус дела" value={cas.case_status_name} />
              <InfoRow icon={FileText} label="Тип дела" value={cas.case_type} />
              <InfoRow icon={MapPin} label="Место ДТП" value={cas.accident_location} />
              <InfoRow icon={MapPin} label="Район" value={cas.district} />
              <InfoRow icon={Calendar} label="Дата ДТП" value={formatDateTime(cas.accident_datetime)} />
              <InfoRow
                icon={Info}
                label="Процент услуги"
                value={cas.service_percentage != null ? `${cas.service_percentage}%` : null}
              />
              <InfoRow icon={ShieldCheck} label="Страховая компания" value={cas.insurance_name} />
              <InfoRow icon={User} label="Ваш юрист" value={cas.lawyer_name} />
              <InfoRow icon={Building2} label="Офис" value={cas.office_name} />
              <InfoRow icon={Calendar} label="Дата открытия" value={formatDateTime(cas.created_at)} />
            </section>

            <div className="space-y-5">
              <TextBlock title="Описание дела" value={cas.description} />
              <TextBlock title="Сведения ГАИ" value={cas.gai_info} />
              <TextBlock title="Дополнительная информация" value={cas.general_info} />
            </div>
          </div>
        )}

        {activeTab === 'stages' && (
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="mb-5 text-xs font-black uppercase tracking-[0.18em] text-slate-400">Ход дела</h2>
            {stages.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-100 px-5 py-10 text-center">
                <CheckCircle2 size={26} className="mx-auto mb-2 text-slate-200" />
                <p className="text-sm font-bold text-slate-400">Этапы появятся после начала работы по делу</p>
              </div>
            ) : (
              <div className="relative">
                <div className="absolute bottom-0 left-3.5 top-0 w-px bg-slate-100" />
                <div className="space-y-5">
                  {stages.map((stage, index) => (
                    <div key={`${stage.stage_name}-${stage.created_at}-${index}`} className="relative flex gap-4">
                      <div className="z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white bg-blue-600 shadow-md">
                        <CheckCircle2 size={14} className="text-white" />
                      </div>
                      <div className="min-w-0 pt-0.5">
                        <div className="text-sm font-black text-slate-800">{stage.stage_name}</div>
                        {stage.note && <p className="mt-1 whitespace-pre-wrap text-sm font-medium leading-6 text-slate-500">{stage.note}</p>}
                        <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                          {formatDate(stage.event_date || stage.created_at)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'documents' && (
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Документы</h2>
                <p className="mt-1 text-sm font-medium text-slate-500">Загрузите фото, PDF или документы по делу.</p>
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-blue-100 bg-blue-50 px-4 text-sm font-black uppercase tracking-[0.14em] text-blue-700 transition hover:bg-blue-100"
              >
                <Upload size={16} />
                Выбрать
              </button>
            </div>

            {docs.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-100 px-5 py-10 text-center">
                <FileText size={28} className="mx-auto mb-2 text-slate-200" />
                <p className="text-sm font-bold text-slate-400">Документов пока нет</p>
              </div>
            ) : (
              <div className="space-y-2">
                {docs.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 transition hover:bg-slate-100">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-600">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-slate-700">{doc.original_filename}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-400">
                        <span>{formatSize(doc.size_bytes)} · {formatDate(doc.created_at)}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ${uploaderBadge(doc)}`}>
                          {uploaderLabel(doc)}
                        </span>
                        {doc.uploaded_by_name && <span>{doc.uploaded_by_name}</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      disabled={downloading === doc.id}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-transparent text-slate-400 transition hover:border-slate-200 hover:bg-white hover:text-blue-600 disabled:opacity-50"
                      aria-label={`Скачать ${doc.original_filename}`}
                    >
                      {downloading === doc.id ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
