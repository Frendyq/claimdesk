'use client'

import { resolveStatusBadgeConfig } from './status-badge-config.js';

export default function StatusBadge({ status, label }: { status: string; label?: string }) {
  const config = resolveStatusBadgeConfig(status, label);
  
  return (
    <span 
      className={`
        inline-flex items-center gap-2 px-3 py-1.5 
        rounded-[12px] text-[10px] font-black uppercase tracking-[0.2em] 
        border transition-all duration-300
        ${config.wrap}
      `}
    >
      <span className="relative flex h-1.5 w-1.5 items-center justify-center">
        {config.pulse && (
          <span className={`absolute inline-flex h-full w-full rounded-full opacity-50 animate-ping ${config.dot}`} />
        )}
        <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${config.dot}`} />
      </span>
      
      <span className="leading-none mt-[1px]">
        {config.text}
      </span>
    </span>
  );
}
