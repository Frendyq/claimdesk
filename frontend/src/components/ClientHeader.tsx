import { Link, useLocation } from 'react-router-dom';
import { FilePlus2, FolderOpen, Home, LogOut, UserRound } from 'lucide-react';
import BrandLogo from './BrandLogo';
import keycloak from '../keycloak';
import { CLIENT_PORTAL_LABEL } from '../content/brand';

const navLink = (active: boolean) =>
  `inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-[0.14em] transition-all ${
    active
      ? 'bg-slate-900 text-white shadow-lg shadow-slate-200'
      : 'border border-slate-200 bg-white text-slate-500 hover:border-slate-900 hover:text-slate-900'
  }`;

const mobileNavLink = (active: boolean) =>
  `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[10px] font-black uppercase tracking-[0.08em] transition-all ${
    active ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function ClientHeader() {
  const location = useLocation();
  const isCases = location.pathname.startsWith('/client/cabinet') || location.pathname.startsWith('/client/cases/');
  const isProfile = location.pathname === '/client/profile';

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_10px_40px_-32px_rgba(15,23,42,0.55)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:py-4">
          <Link to="/" className="min-w-0 shrink">
            <BrandLogo
              subtitle={CLIENT_PORTAL_LABEL}
              className="min-w-0"
              iconWrapperClassName="h-10 w-10 rounded-xl md:h-11 md:w-11"
              titleClassName="truncate"
              subtitleClassName="hidden sm:block"
            />
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            <Link to="/client/profile" className={navLink(isProfile)}>
              <UserRound size={14} />
              Профиль
            </Link>
            <Link to="/client/cabinet" className={navLink(isCases)}>
              <FolderOpen size={14} />
              Мои дела
            </Link>
            <Link to="/apply" className={navLink(location.pathname === '/apply')}>
              <FilePlus2 size={14} />
              Заявка
            </Link>
            <button
              onClick={() => keycloak.logout({ redirectUri: window.location.origin })}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-rose-600 transition-all hover:bg-rose-600 hover:text-white"
            >
              <LogOut size={14} />
              Выйти
            </button>
          </div>

          <button
            onClick={() => keycloak.logout({ redirectUri: window.location.origin })}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 md:hidden"
            aria-label="Выйти из аккаунта"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 shadow-[0_-14px_40px_-28px_rgba(15,23,42,0.65)] backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-md items-center gap-1">
          <Link to="/" className={mobileNavLink(location.pathname === '/')}>
            <Home size={17} />
            Главная
          </Link>
          <Link to="/apply" className={mobileNavLink(location.pathname === '/apply')}>
            <FilePlus2 size={17} />
            Заявка
          </Link>
          <Link to="/client/cabinet" className={mobileNavLink(isCases)}>
            <FolderOpen size={17} />
            Дела
          </Link>
          <Link to="/client/profile" className={mobileNavLink(isProfile)}>
            <UserRound size={17} />
            Профиль
          </Link>
        </div>
      </nav>
    </>
  );
}
