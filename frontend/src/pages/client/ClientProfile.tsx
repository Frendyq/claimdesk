import { useEffect, useState } from 'react';
import { Car, CheckCircle2, CreditCard, Loader2, LogOut, Mail, MapPin, Phone, Save, User } from 'lucide-react';
import ClientHeader from '../../components/ClientHeader';
import keycloak from '../../keycloak';
import { api } from '../../services/api';

interface Profile {
  client_id: number;
  full_name: string;
  phone: string;
  iin: string;
  email: string;
  vehicle_info: string;
  vehicle_location: string;
  created_at: string;
}

const fieldClass =
  'min-h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base font-medium outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50';

export default function ClientProfile() {
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    iin: '',
    email: '',
    vehicle_info: '',
    vehicle_location: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/me/client')
      .then((profile: Profile) => {
        setForm({
          full_name: profile.full_name ?? '',
          phone: profile.phone ?? '',
          iin: profile.iin ?? '',
          email: profile.email ?? '',
          vehicle_info: profile.vehicle_info ?? '',
          vehicle_location: profile.vehicle_location ?? '',
        });
      })
      .catch(() => setError('Не удалось загрузить профиль'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!form.full_name.trim()) {
      setError('ФИО обязательно');
      return;
    }

    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await api.put('/me/client', form);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (event: any) {
      setError(event.message ?? 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-[calc(5rem+env(safe-area-inset-bottom))] text-slate-900 md:pb-10">
      <ClientHeader />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="mb-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">личный кабинет</p>
          <h1 className="mt-2 text-2xl font-black tracking-normal text-slate-900 sm:text-3xl">Мой профиль</h1>
          <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
            Обновите контактные данные и сведения об автомобиле. Смена пароля управляется через страницу авторизации.
          </p>
        </section>

        {loading ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <Loader2 size={26} className="mx-auto animate-spin text-blue-500" />
          </div>
        ) : (
          <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block md:col-span-2">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <User size={13} />
                  ФИО
                </span>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))}
                  placeholder="Иванов Иван Иванович"
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <Phone size={13} />
                  Телефон
                </span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                  placeholder="+7 777 000 0000"
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <CreditCard size={13} />
                  ИИН
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.iin}
                  onChange={(event) => setForm((prev) => ({ ...prev, iin: event.target.value }))}
                  placeholder="123456789012"
                  maxLength={12}
                  className={fieldClass}
                />
              </label>

              <label className="block md:col-span-2">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <Mail size={13} />
                  Email
                </span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                  placeholder="client@example.com"
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <Car size={13} />
                  Автомобиль
                </span>
                <input
                  type="text"
                  value={form.vehicle_info}
                  onChange={(event) => setForm((prev) => ({ ...prev, vehicle_info: event.target.value }))}
                  placeholder="Toyota Camry"
                  className={fieldClass}
                />
              </label>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">
                  <MapPin size={13} />
                  Госномер
                </span>
                <input
                  type="text"
                  value={form.vehicle_location}
                  onChange={(event) => setForm((prev) => ({ ...prev, vehicle_location: event.target.value }))}
                  placeholder="001 AAA 01"
                  className={fieldClass}
                />
              </label>
            </div>

            {error && (
              <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
              </div>
            )}

            {saved && (
              <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
                <CheckCircle2 size={16} />
                Данные сохранены
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-blue-100 transition hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Сохранение...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Сохранить
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => keycloak.logout({ redirectUri: window.location.origin })}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-5 text-sm font-black uppercase tracking-[0.14em] text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} />
                Выйти
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
