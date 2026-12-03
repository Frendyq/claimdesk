'use client'

import { useEffect, useRef, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Scale } from 'lucide-react';
import { BRAND_NAME } from './content/brand';
import { DictionaryProvider } from './contexts/DictionaryContext';
import keycloak from './keycloak';
import { router } from './router';

const loaderVariants = {
  exit: {
    opacity: 0,
    filter: 'blur(20px)',
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
} as const;

export default function App() {
  const [ready, setReady] = useState(false);
  const init = useRef(false);

  useEffect(() => {
    if (init.current) return;
    init.current = true;

    keycloak
      .init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
        silentCheckSsoFallback: false,
        checkLoginIframe: false,
        messageReceiveTimeout: 1000,
        pkceMethod: 'S256',
      })
      .then(() => {
        setReady(true);
      })
      .catch((error) => {
        console.error('Keycloak init error:', error);
        setReady(true);
      });
  }, []);

  return (
    <DictionaryProvider>
      <AnimatePresence mode="wait">
        {!ready ? (
          <motion.div
            key="global-loader"
            variants={loaderVariants}
            exit="exit"
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-white"
          >
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#301d55]/5 blur-[100px]" />

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative z-10 flex flex-col items-center"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="mb-10 flex h-20 w-20 items-center justify-center rounded-[24px] border border-white/10 bg-[#301d55] text-white shadow-2xl shadow-violet-900/30"
              >
                <Scale size={36} strokeWidth={2} />
              </motion.div>

              <div className="flex flex-col items-center gap-5">
                <div className="select-none text-[14px] font-black uppercase tracking-[0.4em] text-[#301d55]">
                  {BRAND_NAME}
                </div>

                <div className="flex items-center gap-3 rounded-full border border-slate-100 bg-slate-50 px-5 py-2.5 shadow-inner">
                  <div className="relative h-3 w-3">
                    <div className="absolute inset-0 rounded-full border-2 border-[#301d55]/20" />
                    <div className="absolute inset-0 animate-spin rounded-full border-2 border-[#301d55] border-t-transparent" />
                  </div>
                  <span className="pt-[1px] text-[9px] font-black uppercase tracking-widest text-slate-400">
                    Загрузка...
                  </span>
                </div>
              </div>
            </motion.div>

            <div className="absolute bottom-12 text-[8px] font-black uppercase tracking-[0.5em] text-slate-300 opacity-50">
              Infrastructure v3.0.4
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="app-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <RouterProvider router={router} />
          </motion.div>
        )}
      </AnimatePresence>
    </DictionaryProvider>
  );
}
