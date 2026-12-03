'use client'

import React, { useEffect, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, ZoomIn, ZoomOut, Download, Trash2,
  ChevronLeft, ChevronRight, FileText,
} from "lucide-react";
import type { CaseDocument } from "../../../types";

interface FilePreviewModalProps {
  docs: CaseDocument[];
  previewDoc: CaseDocument;
  currentIndex: number;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  setPreviewDoc: (doc: CaseDocument | null) => void;
  openPreview: (index: number) => void;
  handlePrev: () => void;
  handleNext: () => void;
  forceDownload: (url: string, filename: string) => void;
  handleDeleteFile: (id: number) => void;
}

// --- ⚙️ АНИМАЦИИ (TS-Safe & Smooth) ---
const backdropVariants = {
  hidden: { opacity: 0, backdropFilter: "blur(0px)" },
  show: { opacity: 1, backdropFilter: "blur(24px)", transition: { duration: 0.3 } },
  exit: { opacity: 0, backdropFilter: "blur(0px)", transition: { duration: 0.2 } }
} as const;

const contentVariants = {
  hidden: { opacity: 0, scale: 0.95, filter: "blur(10px)" },
  show: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { type: "spring", damping: 25, stiffness: 200 } },
  exit: { opacity: 0, scale: 0.98, filter: "blur(5px)", transition: { duration: 0.2 } }
} as const;

export default function FilePreviewModal({
  docs, previewDoc, currentIndex, zoom, setZoom,
  setPreviewDoc, openPreview, handlePrev, handleNext,
  forceDownload, handleDeleteFile,
}: FilePreviewModalProps) {
  
  // 1. ✨ Сброс зума (useCallback не нужен, так как это просто сайд-эффект)
  useEffect(() => { setZoom(1); }, [currentIndex, setZoom]);

  // 2. ✨ Горячие клавиши (Добавили проверку, чтобы не спамить)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev, setPreviewDoc]);

  const isImage = previewDoc.original_filename.match(/\.(jpg|jpeg|png|gif|webp)$/i);
  const isPdf = previewDoc.original_filename.match(/\.(pdf)$/i);

  return (
    <motion.div
      variants={backdropVariants} initial="hidden" animate="show" exit="exit"
      className="fixed inset-0 z-[150] flex flex-col bg-slate-950/95 transform-gpu"
      onClick={() => setPreviewDoc(null)}
    >
      {/* ── 1. ПАНЕЛЬ УПРАВЛЕНИЯ (Top Bar) ── */}
      <div
        className="w-full h-[88px] px-8 flex items-center justify-between border-b border-white/10 bg-slate-900/40 backdrop-blur-md relative z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-1/3">
          <button
            onClick={() => setPreviewDoc(null)}
            className="flex items-center gap-3 px-5 py-3 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-all group"
          >
            <div className="p-1.5 bg-white/5 rounded-full group-hover:bg-rose-500 transition-colors">
              <X size={14} strokeWidth={3} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">Закрыть</span>
          </button>
        </div>

        <div className="flex-1 text-center">
          <h3 className="text-white font-black text-[13px] uppercase tracking-[0.15em] truncate max-w-md mx-auto">
            {previewDoc.original_filename}
          </h3>
          <div className="text-[9px] text-white/30 font-black mt-1 tracking-widest uppercase">
            Документ {currentIndex + 1} <span className="mx-1">/</span> {docs.length}
          </div>
        </div>

        <div className="w-1/3 flex items-center justify-end gap-3">
          {isImage && (
            <div className="flex items-center bg-white/5 rounded-2xl p-1 border border-white/10 mr-2">
              <button onClick={() => setZoom((prev) => Math.max(0.5, prev - 0.25))} className="p-2 text-white/40 hover:text-white transition-all"><ZoomOut size={16} /></button>
              <span className="text-[10px] font-bold text-white w-10 text-center font-mono opacity-60">{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom((prev) => Math.min(4, prev + 0.25))} className="p-2 text-white/40 hover:text-white transition-all"><ZoomIn size={16} /></button>
            </div>
          )}
          
          <button
            onClick={() => forceDownload(previewDoc.download_url!, previewDoc.original_filename)}
            className="p-3.5 bg-white/5 text-emerald-400 hover:bg-emerald-500 hover:text-white rounded-2xl border border-white/10 transition-all active:scale-90"
          >
            <Download size={18} strokeWidth={2.5} />
          </button>
          
          <button
            onClick={() => { handleDeleteFile(previewDoc.id); setPreviewDoc(null); }}
            className="p-3.5 bg-white/5 text-rose-400 hover:bg-rose-500 hover:text-white rounded-2xl border border-white/10 transition-all active:scale-90"
          >
            <Trash2 size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* ── 2. ОСНОВНАЯ ЗОНА ── */}
      <div className="flex-1 flex overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
        
        {/* Навигация (Слева) */}
        <div className="absolute left-0 inset-y-0 w-32 flex items-center justify-center z-10 pointer-events-none">
          <button onClick={handlePrev} className="pointer-events-auto p-5 text-white/20 hover:text-white hover:bg-white/5 rounded-full transition-all active:scale-75">
            <ChevronLeft size={48} strokeWidth={1.5} />
          </button>
        </div>

        {/* Плеер / Просмотрщик */}
        <div className="flex-1 relative flex items-center justify-center p-8 sm:p-16 overflow-hidden transform-gpu">
          <AnimatePresence mode="wait">
            <motion.div 
              key={previewDoc.id}
              variants={contentVariants} initial="hidden" animate="show" exit="exit"
              className="w-full h-full flex items-center justify-center"
            >
              {isImage ? (
                <motion.img
                  src={previewDoc.download_url}
                  alt="Preview"
                  animate={{ scale: zoom }}
                  transition={{ type: "spring", damping: 30, stiffness: 300 }}
                  className="max-h-full max-w-full object-contain shadow-2xl rounded-sm origin-center cursor-grab active:cursor-grabbing will-change-transform"
                  drag={zoom > 1}
                  dragConstraints={{ left: -300 * zoom, right: 300 * zoom, top: -300 * zoom, bottom: 300 * zoom }}
                />
              ) : isPdf ? (
                <iframe
                  src={`${previewDoc.download_url}#view=FitH`}
                  className="w-full h-full max-w-5xl bg-white rounded-[24px] shadow-2xl border border-white/5"
                  title={previewDoc.original_filename}
                />
              ) : (
                <div className="bg-slate-900/60 backdrop-blur-2xl p-16 rounded-[48px] border border-white/5 text-center space-y-8 shadow-2xl">
                  <div className="w-24 h-24 bg-white/5 text-white/20 rounded-3xl flex items-center justify-center mx-auto border border-white/10 shadow-inner">
                    <FileText size={48} />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-white font-black text-xl uppercase tracking-tighter">Формат не поддерживается</h4>
                    <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Файл: {previewDoc.original_filename.split(".").pop()}</p>
                  </div>
                  <button onClick={() => forceDownload(previewDoc.download_url!, previewDoc.original_filename)} className="px-10 py-5 bg-white text-slate-950 rounded-full font-black text-[11px] uppercase tracking-[0.2em] hover:bg-emerald-400 transition-all">
                    Скачать для просмотра
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Навигация (Справа) */}
        <div className="absolute right-[260px] inset-y-0 w-32 flex items-center justify-center z-10 pointer-events-none">
          <button onClick={handleNext} className="pointer-events-auto p-5 text-white/20 hover:text-white hover:bg-white/5 rounded-full transition-all active:scale-75">
            <ChevronRight size={48} strokeWidth={1.5} />
          </button>
        </div>

        {/* ── 3. БОКОВОЙ АРХИВ (Thumbnails) ── */}
        <div className="w-[260px] bg-slate-900/60 backdrop-blur-3xl border-l border-white/10 p-6 flex flex-col z-20">
          <div className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em] mb-6 text-center">
            Галерея документов
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
            {docs.map((d: CaseDocument, i: number) => (
              <ThumbnailItem 
                key={d.id} 
                d={d} 
                isActive={i === currentIndex} 
                onClick={() => openPreview(i)} 
              />
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ✨ Меноизированная миниатюра (чтобы список не лагал при зуме!)
const ThumbnailItem = memo(({ d, isActive, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full aspect-[4/3] rounded-[20px] overflow-hidden border-2 transition-all duration-500 relative group ${
      isActive 
        ? "border-emerald-500 shadow-lg shadow-emerald-500/20 scale-[1.02]" 
        : "border-transparent opacity-30 hover:opacity-100 hover:border-white/20"
    }`}
  >
    {d.original_filename.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
      <img src={d.download_url} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="thumb" />
    ) : (
      <div className="w-full h-full bg-slate-800 flex flex-col items-center justify-center gap-2">
        <FileText size={20} className={isActive ? "text-emerald-400" : "text-white/20"} />
        <span className="text-[8px] text-white/30 font-black uppercase tracking-widest">{d.original_filename.split(".").pop()}</span>
      </div>
    )}
    {isActive && <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none" />}
  </button>
));