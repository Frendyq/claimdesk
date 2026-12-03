import { type ChangeEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Paperclip,
  Phone,
  Scale,
  User,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { BRAND_NAME } from '../../content/brand';

const steps = ['Контакты', 'Ситуация', 'Файлы'] as const;

export default function ApplyForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ full_name: '', phone: '', description: '' });
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canGoNext = useMemo(() => {
    if (step === 0) return Boolean(form.full_name.trim() && form.phone.trim());
    if (step === 1) return Boolean(form.description.trim());
    return true;
  }, [form.description, form.full_name, form.phone, step]);

  const formatSize = (size: number) => {
    if (size < 1024) return `${size} Б`;
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} КБ`;
    return `${(size / (1024 * 1024)).toFixed(1)} МБ`;
  };

  const handleFilesChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    if (!selected.length) return;

    setFiles((prev) => [...prev, ...selected]);
    event.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, currentIndex) => currentIndex !== index));
  };

  const next = () => {
    if (!canGoNext) {
      setError(step === 0 ? 'Укажите ФИО и телефон' : 'Опишите ситуацию');
      return;
    }

    setError('');
    setStep((current) => Math.min(current + 1, steps.length - 1));
  };

  const submit = async () => {
    if (!form.full_name.trim() || !form.phone.trim() || !form.description.trim()) {
      setError('Пожалуйста, заполните обязательные поля');
      setStep(!form.full_name.trim() || !form.phone.trim() ? 0 : 1);
      return;
    }

    setError('');
    setLoading(true);
    try {
      if (files.length > 0) {
        await api.postPublicMultipart('/applications', form, files);
      } else {
        await api.postPublic('/applications', form);
      }
      navigate('/success');
    } catch (event: any) {
      setError(event?.message ? `Ошибка отправки: ${event.message}` : 'Ошибка отправки. Попробуйте позже.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-200">
              <Scale size={18} />
            </div>
            <span className="truncate text-sm font-black text-slate-900">{BRAND_NAME}</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-slate-400 transition hover:text-blue-700">
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">На главную</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-4xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
        <aside className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">заявка</p>
          <h1 className="mt-2 text-2xl font-black tracking-normal text-slate-900 sm:text-3xl">Расскажите, что произошло</h1>
          <p className="mt-3 text-sm font-medium leading-6 text-slate-500">
            Заявку можно отправить с телефона. Фото, PDF и документы прикрепляются сразу или позже в личном кабинете.
          </p>

          <div className="mt-6 grid gap-2">
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  step === index
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-slate-100 bg-slate-50 text-slate-500 hover:bg-white'
                }`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black">
                  {index + 1}
                </span>
                <span className="text-sm font-black">{label}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Шаг {step + 1} из {steps.length}</p>
              <h2 className="mt-1 text-xl font-black text-slate-900">{steps[step]}</h2>
            </div>
            <div className="hidden text-xs font-bold text-slate-400 sm:block">Ответим после обработки заявки</div>
          </div>

          {step === 0 && (
            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <User size={13} />
                  Ваше ФИО
                </span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Иванов Иван Иванович"
                  value={form.full_name}
                  onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))}
                  className="min-h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base font-bold outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <Phone size={13} />
                  Телефон
                </span>
                <input
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  placeholder="+7 (700) 000-00-00"
                  value={form.phone}
                  onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                  className="min-h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base font-bold outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                />
              </label>
            </div>
          )}

          {step === 1 && (
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                <FileText size={13} />
                Описание ситуации
              </span>
              <textarea
                placeholder="Кратко опишите ДТП, страховой спор, дату, место и что уже известно..."
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                className="min-h-48 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold leading-7 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
            </label>
          )}

          {step === 2 && (
            <div>
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-6 text-center transition hover:border-blue-300 hover:bg-white">
                <Paperclip size={24} className="text-blue-600" />
                <span className="text-sm font-black text-slate-700">Прикрепить документы, фото или PDF</span>
                <span className="text-xs font-medium text-slate-400">Можно выбрать несколько файлов</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                  onChange={handleFilesChange}
                  disabled={loading}
                />
              </label>

              {files.length > 0 && (
                <div className="mt-4 space-y-2">
                  {files.map((file, index) => (
                    <div key={`${file.name}-${file.size}-${index}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-700">{file.name}</div>
                        <div className="text-xs text-slate-400">{formatSize(file.size)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        disabled={loading}
                        className="shrink-0 rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                        aria-label={`Удалить ${file.name}`}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-red-100 bg-red-50 p-3.5 text-sm font-bold text-red-600">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(current - 1, 0))}
              disabled={step === 0 || loading}
              className="min-h-12 rounded-2xl border border-slate-200 px-5 text-sm font-black uppercase tracking-[0.14em] text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Назад
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
              >
                Далее
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={loading}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Отправка...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    Отправить заявку
                  </>
                )}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
