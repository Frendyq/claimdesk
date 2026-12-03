'use client';

import { useMemo } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import keycloak from '../keycloak';
import { getAuthorizedHomePath, isStaffUser } from '../auth/roles';
import { resolveStaffRouteDecision } from './route-guards.js';

interface Props { allowClient?: boolean; }

export default function StaffRoute({ allowClient }: Props) {
  const decision = useMemo(() => resolveStaffRouteDecision({
    authenticated: Boolean(keycloak.authenticated),
    isStaff: isStaffUser(),
    allowClient,
    currentUrl: window.location.href,
    homePath: getAuthorizedHomePath(),
  }), [allowClient]);

  // 1. СЛУЧАЙ: НУЖЕН ЛОГИН
  if (decision.type === 'login') {
    keycloak.login({ redirectUri: decision.redirectUri });
    
    return (
      <div className="min-h-screen bg-[#fcfcfd] flex flex-col items-center justify-center gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
             <div className="w-12 h-12 border-4 border-slate-100 rounded-full" />
             <div className="w-12 h-12 border-4 border-[#301d55] border-t-transparent rounded-full animate-spin absolute top-0" />
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#301d55]">Авторизация</p>
            <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-1">Перенаправление в Keycloak...</p>
          </div>
        </motion.div>
      </div>
    );
  }

  // 2. СЛУЧАЙ: ТЫ НЕ ТОТ, КТО НАМ НУЖЕН (РЕДИРЕКТ)
  if (decision.type === 'redirect') {
    return <Navigate to={decision.to} replace />;
  }

  // 3. СЛУЧАЙ: ПРОХОДИ
  return <Outlet />;
}