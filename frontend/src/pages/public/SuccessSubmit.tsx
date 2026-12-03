import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, FilePlus2 } from 'lucide-react';

export default function SuccessSubmit() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-7 text-center shadow-2xl shadow-emerald-900/5 sm:p-10">
        <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
          <CheckCircle2 size={42} strokeWidth={2.5} />
        </div>

        <h1 className="text-3xl font-black tracking-normal text-slate-900">Заявка отправлена</h1>
        <p className="mt-4 text-base font-medium leading-7 text-slate-600">
          Мы зарегистрировали обращение. Специалист свяжется с вами после обработки заявки.
        </p>

        <div className="mt-7 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
          Если нужно, дополнительные документы можно будет добавить позже
        </div>

        <div className="mt-8 grid gap-3">
          <Link
            to="/"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-slate-200 transition hover:bg-slate-800"
          >
            <ArrowLeft size={17} />
            На главную
          </Link>
          <Link
            to="/apply"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 text-sm font-black uppercase tracking-[0.14em] text-slate-600 transition hover:bg-slate-50"
          >
            <FilePlus2 size={17} />
            Новая заявка
          </Link>
        </div>
      </div>
    </div>
  );
}
