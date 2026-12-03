'use client'

import React, { useState, useMemo, memo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LogOut, ChevronDown } from 'lucide-react';
import keycloak from '../keycloak';
import BrandLogo from './BrandLogo';


const MemoNav = memo(({ pathname, isChief }: { pathname: string; isChief: boolean }) => {
  const NAV = [
    { p: '/staff/dashboard', l: 'Обзор' },
    { p: '/staff/cases', l: 'Реестр' },
    { p: '/staff/queue', l: 'Заявки' },
    ...(isChief ? [{ p: '/staff/users', l: 'Команда' }] : []),
  ];

  return (
    <nav className="hidden md:flex items-center gap-1 bg-slate-100/50 p-1 rounded-[22px] border border-slate-200/50">
      {NAV.map(n => {
        const active = pathname === n.p || (n.p === '/staff/cases' && pathname.startsWith('/staff/cases'));
        return (
          <Link 
            key={n.p} 
            to={n.p} 
            className={`relative px-8 py-3.5 rounded-[16px] text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${active ? 'text-white' : 'text-[#301d55]/50 hover:text-[#301d55]'}`}
          >
            {active && (
              <motion.div
                layoutId="navTab"
                className="absolute inset-0 bg-[#301d55] rounded-[16px]"
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
              />
            )}
            <span className="relative z-10">{n.l}</span>
          </Link>
        );
      })}
    </nav>
  );
});

export default function StaffLayout({ children, title }: { children: React.ReactNode; title?: string }) {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  
  const isChief = useMemo(() => keycloak.hasRealmRole('chief'), []);
  
  const userInfo = useMemo(() => ({
    name: (keycloak.tokenParsed as any)?.name ?? 'Admin',
    initials: ((keycloak.tokenParsed as any)?.name?.[0] ?? 'A').toUpperCase()
  }), []);

  return (
    <div className="min-h-screen bg-[#f8f9fa] font-sans text-[#301d55] selection:bg-[#301d55] selection:text-white">
      
      {/* HEADER */}
      <header className="top-0 z-[100] px-8 py-4 transform-gpu">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white/95 border border-slate-200 shadow-sm rounded-[28px] h-24 px-8 flex items-center justify-between transition-all duration-500">
            
            <Link to="/staff/dashboard" className="group active:scale-95 transition-transform">
              <BrandLogo
                titleClassName="text-lg font-black tracking-tighter uppercase"
                iconWrapperClassName="bg-[#301d55] rounded-xl shadow-md group-hover:rotate-[-5deg] transition-transform" subtitle={''} 
              />
            </Link>

            <MemoNav pathname={loc.pathname} isChief={isChief} />

            <div className="relative">
              <button 
                onClick={() => setOpen(!open)} 
                className={`flex items-center gap-3 p-1.5 pl-4 rounded-[18px] transition-all ${open ? 'bg-slate-100' : 'hover:bg-slate-50'}`}
              >
                <div className="hidden lg:block text-left">
                  <div className="text-[11px] font-black uppercase tracking-tight">{userInfo.name}</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-[#301d55] text-white flex items-center justify-center text-[10px] font-black">
                  {userInfo.initials}
                </div>
                <ChevronDown size={14} className={`text-slate-300 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {open && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.98 }}
                    className="absolute right-0 top-full mt-3 w-56 bg-white rounded-[22px] border border-slate-100 z-[110] p-2 overflow-hidden"
                  >
                   <button 
                      onClick={() => keycloak.logout()} 
                      className="flex items-center justify-between w-full px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-500 hover:bg-rose-50 rounded-[14px] transition-all group"
                    >
                      Выйти из системы <LogOut size={14} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* TITLE AREA */}
      {title && (
        <div className="max-w-[1600px] mx-auto px-16 pt-16 select-none pointer-events-none">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-end gap-8"
          >
            <h1 className="text-[90px] xl:text-[110px] font-black text-[#301d55] tracking-[-0.05em] uppercase leading-[0.85] mb-[-5px]">
              {title}
            </h1>
            <div className="flex-1 h-px bg-slate-200 mb-3" />
          </motion.div>
        </div>
      )}
      
      <main className="max-w-[1600px] mx-auto px-16 py-10">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {children}
        </motion.div>
      </main>

      {/* FOOTER */}
      <footer className="max-w-[1600px] mx-auto px-16 py-16 mt-10" style={{ contentVisibility: 'auto' } as any}>
        <div className="pt-8 border-t border-slate-100 flex justify-between items-center opacity-30 hover:opacity-100 transition-opacity duration-500">
           <span className="text-[9px] font-black uppercase tracking-[0.6em]">ClaimDesk Infrastructure</span>
           <span className="text-[9px] font-black uppercase tracking-[0.4em]">v3.0.4 — 2026</span>
        </div>
      </footer>
      
    </div>
  );
}