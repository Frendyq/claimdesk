'use client'

import React, { useState, useMemo} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, FileText, ZoomIn, Download, X, Plus, HardDrive, ChevronDown } from 'lucide-react';
import type { CaseDocument } from '../../../types';

interface CaseFilesProps {
  docs: CaseDocument[];
  uploading: boolean;
  uploadError: string;
  isDeleting: number | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleDeleteFile: (id: number) => void;
  openPreview: (index: number) => void;
}

const fmtSize = (b: number) => b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
const uploaderLabel = (doc: CaseDocument) => doc.uploader_type === 'client' ? 'Клиент' : 'Юрист';
const uploaderBadge = (doc: CaseDocument) =>
  doc.uploader_type === 'client'
    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
    : 'bg-violet-50 text-[#301d55] border-violet-100';

export default function CaseFiles({
  docs = [], uploading, uploadError, isDeleting, 
  handleFileUpload, handleDeleteFile, openPreview
}: CaseFilesProps) {
  
  const [expanded, setExpanded] = useState(false);

  // Разделяем на "всегда видимые" и "скрытые"
  const initialDocs = useMemo(() => docs.slice(0, 3), [docs]);
  const extraDocs = useMemo(() => docs.slice(3), [docs]);
  const hasMore = docs.length > 3;

  return (
    <div className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-slate-200/40 overflow-hidden flex flex-col h-full transform-gpu">
      
      {/* HEADER */}
      <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">Документы</h3>
        <label className="group relative flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-5 py-3 bg-[#301d55] text-white rounded-[16px] cursor-pointer hover:bg-black transition-all active:scale-95 shadow-lg shadow-violet-900/10">
          {uploading ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={14} strokeWidth={3} />}
          <span>{uploading ? 'Загрузка' : 'Добавить'}</span>
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
        </label>
      </div>
      
      {/* CONTENT */}
      <div className="p-6 space-y-3 flex-1 bg-slate-50/30">
        <AnimatePresence>
          {uploadError && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="p-4 bg-rose-50 text-rose-600 rounded-[20px] text-[10px] font-black uppercase tracking-widest border border-rose-100 flex items-center gap-3 mb-2 shadow-sm">
              <AlertCircle size={16} /> {uploadError}
            </motion.div>
          )}
        </AnimatePresence>
        
        {docs.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-300 opacity-40">
            <HardDrive size={32} className="mb-4" />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#301d55]">Нет файлов</span>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* 1. Всегда видимые документы */}
            <AnimatePresence mode="popLayout">
              {initialDocs.map((doc, idx) => (
                <FileItem key={doc.id} doc={doc} idx={idx} isDeleting={isDeleting} handleDeleteFile={handleDeleteFile} openPreview={openPreview} />
              ))}
            </AnimatePresence>

            {/* 2. Скрытые документы */}
            <AnimatePresence>
              {expanded && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                  className="flex flex-col gap-2 overflow-hidden"
                >
                  {extraDocs.map((doc, idx) => (
                    <FileItem key={doc.id} doc={doc} idx={idx + 3} isDeleting={isDeleting} handleDeleteFile={handleDeleteFile} openPreview={openPreview} />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* КНОПКА РАЗВЕРНУТЬ */}
        {hasMore && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full py-3 mt-1 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-[#301d55] bg-white/50 hover:bg-white rounded-[18px] border border-dashed border-slate-200 transition-all active:scale-95 shadow-sm"
          >
            <ChevronDown size={14} className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} />
            {expanded ? 'Свернуть' : `Показать еще (${extraDocs.length})`}
          </button>
        )}
      </div>

      {/* FOOTER */}
      <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
         <span className="px-3 py-1 bg-[#301d55] text-white text-[9px] rounded-full font-black uppercase tracking-widest shadow-md">
            Всего файлов: {docs.length}
          </span>
      </div>
    </div>
  );
}

// анимацию удаления
const FileItem = ({ doc, idx, isDeleting, handleDeleteFile, openPreview }: any) => (
  <motion.div 
    layout
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, scale: 0.95 }}
    className="flex items-center gap-4 p-3 bg-white border border-slate-100 rounded-[22px] hover:border-[#301d55]/20 hover:shadow-lg transition-all group"
  >
    <div className="w-10 h-10 bg-slate-50 rounded-[14px] flex items-center justify-center text-slate-300 group-hover:bg-[#301d55] group-hover:text-white transition-colors">
      <FileText size={18} />
    </div>

    <div className="flex-1 min-w-0">
      <div className="text-xs font-black text-slate-900 truncate uppercase tracking-tight mb-1">{doc.original_filename}</div>
      <div className="flex items-center gap-2">
        <span className="text-[9px] font-mono font-bold text-slate-400">{fmtSize(doc.size_bytes)}</span>
        <span className={`px-2 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-widest ${uploaderBadge(doc)}`}>
          {uploaderLabel(doc)}
        </span>
      </div>
    </div>
    
    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
      <button onClick={() => openPreview(idx)} className="p-2 text-slate-400 hover:text-[#301d55] transition-colors"><ZoomIn size={16} /></button>
      {doc.download_url && <a href={doc.download_url} download className="p-2 text-slate-400 hover:text-emerald-500 transition-colors"><Download size={16} /></a>}
      <button onClick={() => handleDeleteFile(doc.id)} disabled={isDeleting === doc.id} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
        {isDeleting === doc.id ? <div className="w-4 h-4 border-2 border-slate-200 border-t-rose-500 rounded-full animate-spin" /> : <X size={16} />}
      </button>
    </div>
  </motion.div>
);