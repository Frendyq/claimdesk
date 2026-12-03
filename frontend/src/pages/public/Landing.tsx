import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  Car,
  CheckCircle2,
  FileText,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Scale,
  Search,
  ShieldCheck,
} from 'lucide-react';
import PublicHeader from '../../components/PublicHeader';

const services = [
  {
    icon: Car,
    title: 'Споры после ДТП',
    text: 'Разбираем обстоятельства аварии, документы ГАИ и позицию страховой компании.',
  },
  {
    icon: ShieldCheck,
    title: 'Страховые выплаты',
    text: 'Помогаем получить положенную компенсацию и оспорить заниженную оценку ущерба.',
  },
  {
    icon: Scale,
    title: 'Судебная защита',
    text: 'Ведём дело от претензии до суда, если спор нельзя решить переговорами.',
  },
  {
    icon: Search,
    title: 'Экспертиза ущерба',
    text: 'Организуем независимую оценку и собираем доказательства для страховой или суда.',
  },
];

const steps = [
  ['01', 'Оставьте заявку', 'Опишите ДТП или страховой спор и приложите фото, PDF или документы.'],
  ['02', 'Получите консультацию', 'Специалист свяжется с вами, уточнит детали и предложит план действий.'],
  ['03', 'Следите за делом', 'В личном кабинете видны статус, этапы, документы и обновления по делу.'],
  ['04', 'Получите результат', 'Команда доводит процесс до выплаты, соглашения или судебного решения.'],
] as const;

const stats = [
  ['500+', 'выигранных дел'],
  ['98%', 'успешных исходов'],
  ['5 лет', 'практики'],
  ['0 ₸', 'первая консультация'],
] as const;

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-blue-600 px-4 pb-14 pt-12 text-white sm:px-6 sm:pb-20 sm:pt-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[11px] font-black uppercase tracking-[0.18em] text-blue-50 backdrop-blur">
                <CalendarCheck2 size={14} />
                консультация в день обращения
              </div>
              <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-normal sm:text-5xl lg:text-6xl">
                ClaimDesk
              </h1>
              <p className="mt-4 max-w-2xl text-xl font-bold leading-8 text-blue-50 sm:text-2xl">
                Юридическая помощь после ДТП и страховых споров
              </p>
              <p className="mt-5 max-w-2xl text-base font-medium leading-7 text-blue-100 sm:text-lg">
                Подайте заявку с телефона, приложите документы и отслеживайте дело в личном кабинете без звонков и
                ожидания ответа в мессенджерах.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/apply"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-blue-700 shadow-xl shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-blue-50"
                >
                  Подать заявку
                  <ArrowRight size={17} />
                </Link>
                <a
                  href="#how"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-white transition hover:bg-white/15"
                >
                  Как это работает
                </a>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/15 bg-white/10 p-5 shadow-2xl shadow-slate-950/20 backdrop-blur lg:p-7">
              <div className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Личный кабинет</p>
                    <h2 className="mt-2 text-2xl font-black">Дело под контролем</h2>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white">
                    <FileText size={22} />
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  {['Статус дела и этапы', 'Документы и фото', 'Контакты юриста'].map((item) => (
                    <div key={item} className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                      <CheckCircle2 size={18} className="text-emerald-500" />
                      <span className="text-sm font-bold text-slate-700">{item}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-blue-50 p-4">
                    <div className="text-2xl font-black text-blue-700">24/7</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-blue-500">доступ к делу</div>
                  </div>
                  <div className="rounded-2xl bg-emerald-50 p-4">
                    <div className="text-2xl font-black text-emerald-700">online</div>
                    <div className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-emerald-500">загрузка файлов</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="relative z-10 mx-4 -mt-8 max-w-5xl rounded-3xl border border-slate-100 bg-white shadow-xl shadow-slate-200/60 md:mx-auto">
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 md:grid-cols-4 md:divide-y-0">
            {stats.map(([value, label]) => (
              <div key={label} className="p-5 text-center sm:p-7">
                <div className="text-2xl font-black text-blue-700 sm:text-3xl">{value}</div>
                <div className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="services" className="px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">услуги</p>
              <h2 className="mt-3 text-3xl font-black tracking-normal text-slate-900 sm:text-4xl">Помогаем в ключевых точках спора</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((service) => {
                const Icon = service.icon;
                return (
                  <article key={service.title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-200/70">
                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                      <Icon size={22} />
                    </div>
                    <h3 className="text-lg font-black text-slate-900">{service.title}</h3>
                    <p className="mt-3 text-sm font-medium leading-6 text-slate-500">{service.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how" className="bg-white px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">процесс</p>
              <h2 className="mt-3 text-3xl font-black tracking-normal text-slate-900 sm:text-4xl">От заявки до результата в понятных шагах</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {steps.map(([number, title, text]) => (
                <article key={number} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-sm font-black text-blue-700 shadow-sm">
                    {number}
                  </div>
                  <h3 className="text-lg font-black text-slate-900">{title}</h3>
                  <p className="mt-3 text-sm font-medium leading-6 text-slate-500">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-600">о компании</p>
              <h2 className="mt-3 text-3xl font-black tracking-normal text-slate-900 sm:text-4xl">Юристы, которые работают с автостраховыми спорами каждый день</h2>
            </div>
            <div className="space-y-4 text-base font-medium leading-7 text-slate-600">
              <p>
                Мы берём на себя коммуникацию со страховой, сбор документов, претензионную работу и судебное сопровождение.
                Клиент видит движение дела в кабинете и может прикреплять новые файлы с телефона.
              </p>
              <p>
                Первая консультация бесплатна: нам достаточно краткого описания ситуации и документов, которые уже есть на руках.
              </p>
            </div>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 sm:pb-24">
          <div className="mx-auto max-w-5xl rounded-[28px] bg-slate-900 p-6 text-white shadow-2xl shadow-slate-900/20 sm:p-10 md:p-14">
            <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <h2 className="text-3xl font-black tracking-normal sm:text-4xl">Нужна помощь после ДТП?</h2>
                <p className="mt-4 max-w-2xl text-base font-medium leading-7 text-slate-300">
                  Отправьте заявку сейчас. Файлы можно приложить сразу или позже в личном кабинете.
                </p>
              </div>
              <Link
                to="/apply"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-slate-900 transition hover:bg-blue-50"
              >
                Начать
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer id="contacts" className="border-t border-slate-200 bg-white px-4 py-10 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Scale size={18} />
              </div>
              <div className="text-lg font-black text-slate-900">ClaimDesk</div>
            </div>
            <p className="mt-4 text-sm font-medium leading-6 text-slate-500">
              Юридическое сопровождение дел после ДТП и страховых споров.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Контакты</h3>
            <div className="mt-4 space-y-3 text-sm font-bold text-slate-600">
              <a href="tel:+77010000000" className="flex items-center gap-3 hover:text-blue-700">
                <Phone size={16} />
                +7 (701) 000-00-00
              </a>
              <a href="mailto:info@example.com" className="flex items-center gap-3 hover:text-blue-700">
                <Mail size={16} />
                info@example.com
              </a>
              <div className="flex items-center gap-3">
                <MapPin size={16} />
                г. Алматы, ул. Примерная, 1
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Связаться</h3>
            <Link
              to="/apply"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-50 px-5 py-3 text-sm font-black uppercase tracking-[0.14em] text-blue-700 transition hover:bg-blue-100"
            >
              <PhoneCall size={16} />
              Заказать звонок
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
