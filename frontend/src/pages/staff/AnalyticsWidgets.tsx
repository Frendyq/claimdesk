'use client'

import { memo } from 'react';
import { Timer, Activity, Zap } from 'lucide-react';


export const StagePerformance = memo(({ bottlenecks }: any) => {
  const entries = Object.entries(bottlenecks || {});

  return (
    <div className="bg-white border border-slate-200 rounded-[32px] p-8 shadow-sm transform-gpu animate-slide-up w-full">
      
      {/* Шапка виджета */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-100 text-[#130a24] rounded-xl">
            <Timer size={20} strokeWidth={2.5}/>
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em]">Средняя скорость этапов</h3>
          </div>
        </div>
        
      </div>

      {/* Сетка этапов */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {entries.length > 0 ? entries.map(([name, days]: any) => {
          const isCritical = days > 3;
          return (
            <div 
              key={name} 
              className="group relative p-6 rounded-[24px] bg-slate-50 border border-transparent hover:border-slate-200 hover:bg-white transition-all duration-300 transform-gpu"
            >
              {/* Фоновый индикатор для критических этапов (без блюра!) */}
              {isCritical && (
                <div className="absolute top-3 right-3">
                   <Zap size={14} className="text-rose-500 fill-rose-500 animate-pulse" />
                </div>
              )}

              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-4 truncate group-hover:text-violet-600 transition-colors">
                {name}
              </span>

              <div className="flex items-baseline gap-1">
                <span className={`text-4xl font-black font-mono tracking-tighter ${isCritical ? 'text-rose-600' : 'text-[#130a24]'}`}>
                  {days}
                </span>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">дн.</span>
              </div>

              {/* Мини-прогресс бар */}
              <div className="mt-4 h-1 w-full bg-slate-200/50 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${isCritical ? 'bg-rose-500' : 'bg-[#130a24]'}`} 
                  style={{ width: `${Math.min((days / 10) * 100, 100)}%` }} 
                />
              </div>
            </div>
          );
        }) : (
          <div className="col-span-full py-16 flex flex-col items-center justify-center opacity-20 grayscale">
             <Activity size={32} className="mb-4" />
             <span className="text-[10px] font-black uppercase tracking-[0.3em]">Нет данных</span>
          </div>
        )}
      </div>
    </div>
  );
});