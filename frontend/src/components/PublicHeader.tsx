import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, FolderOpen, LogIn, LogOut, Menu, UserRound, X } from 'lucide-react';
import { isClientUser } from '../auth/roles';
import { BRAND_TAGLINE } from '../content/brand';
import keycloak from '../keycloak';
import BrandLogo from './BrandLogo';

const sectionLinks = [
  ['#services', 'Услуги'],
  ['#how', 'Как работаем'],
  ['#about', 'О нас'],
  ['#contacts', 'Контакты'],
] as const;

const sectionLinkClass =
  'rounded-xl px-4 py-2 text-sm font-bold text-slate-500 transition-all hover:bg-white hover:text-slate-900';

const actionButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-[0.14em] transition-all';

export default function PublicHeader() {
  const isClient = isClientUser();
  const [open, setOpen] = useState(false);

  const handleLogin = () => {
    keycloak.login({ redirectUri: `${window.location.origin}/auth/redirect` });
  };

  const renderAuthActions = () => {
    if (!keycloak.authenticated) {
      return (
        <button
          onClick={handleLogin}
          className={`${actionButtonClass} border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100`}
        >
          <LogIn size={14} />
          Войти
        </button>
      );
    }

    if (!isClient) {
      return (
        <Link to="/staff/dashboard" className={`${actionButtonClass} border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100`}>
          Войти в CRM
        </Link>
      );
    }

    return (
      <>
        <Link to="/client/cabinet" className={`${actionButtonClass} border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100`}>
          <FolderOpen size={14} />
          Мои дела
        </Link>
        <Link to="/client/profile" className={`${actionButtonClass} bg-slate-900 text-white shadow-lg shadow-slate-200`}>
          <UserRound size={14} />
          Кабинет
        </Link>
        <button
          onClick={() => keycloak.logout({ redirectUri: window.location.origin })}
          className={`${actionButtonClass} border border-rose-100 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white`}
        >
          <LogOut size={14} />
          Выйти
        </button>
      </>
    );
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_10px_40px_-32px_rgba(15,23,42,0.55)] backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="min-w-0 shrink">
            <BrandLogo
              subtitle={BRAND_TAGLINE}
              className="min-w-0"
              iconWrapperClassName="h-10 w-10 rounded-xl md:h-11 md:w-11"
              subtitleClassName="hidden sm:block"
            />
          </Link>

          <nav className="hidden items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50/80 p-1.5 lg:flex">
            {sectionLinks.map(([href, label]) => (
              <a key={href} href={href} className={sectionLinkClass}>
                {label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {renderAuthActions()}
            <Link to="/apply" className={`${actionButtonClass} bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700`}>
              <FilePlus2 size={14} />
              Подать заявку
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 md:hidden"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {open && (
          <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {sectionLinks.map(([href, label]) => (
                <a key={href} href={href} onClick={() => setOpen(false)} className={sectionLinkClass}>
                  {label}
                </a>
              ))}
            </div>
            <div className="grid gap-2">
              {renderAuthActions()}
              <Link
                to="/apply"
                onClick={() => setOpen(false)}
                className={`${actionButtonClass} bg-blue-600 text-white shadow-lg shadow-blue-200 hover:bg-blue-700`}
              >
                <FilePlus2 size={14} />
                Подать заявку
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
