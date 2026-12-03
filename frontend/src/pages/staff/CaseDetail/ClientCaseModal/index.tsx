'use client'

import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Save, Loader2, X } from 'lucide-react';

import { useClientLogic } from './useClientLogic';
import ClientSearch from './ClientSearch';
import ClientForm from './ClientForm';
import type { Case } from '../../../../types';
import type { Participant } from '../CaseParticipants';

interface ClientCaseModalProps {
  cas: Case;
  id: string;
  clientForm: any;
  setClientForm: React.Dispatch<React.SetStateAction<any>>;
  setShowClientModal: (show: boolean) => void;
  load: () => Promise<void>;
  participants: Participant[];
}

const backdropVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } }
} as const;

const modalVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { 
    opacity: 1, 
    y: 0, 
    transition: { 
      duration: 0.2, 
      ease: "easeOut" 
    } 
  },
  exit: { 
    opacity: 0, 
    y: 10, 
    transition: { duration: 0.15 } 
  }
} as const;

// Мемоизация 
const MemoSearch = memo(ClientSearch);
const MemoForm = memo(ClientForm);

export default function ClientCaseModal({
  cas, id, clientForm, setClientForm, setShowClientModal, load, participants
}: ClientCaseModalProps) {
  
  const logic = useClientLogic(
    cas, id, participants, clientForm, setClientForm, setShowClientModal, load
  );

  return (
    <motion.div 
      variants={backdropVariants} initial="hidden" animate="show" exit="exit"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/80"
      onClick={() => setShowClientModal(false)}
    >
      <motion.div 
        variants={modalVariants}
        onClick={e => e.stopPropagation()}
        className="bg-white w-full max-w-6xl max-h-[90vh] rounded-[32px] shadow-2xl overflow-hidden flex flex-col"
      >
        
        {/* HEADER */}
        <div className="shrink-0 px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-[#301d55] shadow-sm">
              <UserPlus size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tighter leading-none mb-1">
                Профиль клиента
              </h3>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest opacity-60">
                Реестр ClaimDesk
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button onClick={() => setShowClientModal(false)} className="p-3 text-slate-400 hover:text-rose-500 transition-colors">
              <X size={20} strokeWidth={3} />
            </button>
            
            <button
              onClick={logic.handleSave}
              disabled={logic.clientSaving || !clientForm.full_name || !logic.participantStatus}
              className="flex items-center gap-3 px-6 py-3 bg-[#301d55] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all disabled:opacity-30 shadow-lg shadow-violet-900/20"
            >
              {logic.clientSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{cas.client_id ? 'Обновить' : 'Привязать'}</span>
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-8 bg-slate-50/20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <MemoSearch 
              search={logic.search}
              setSearch={logic.setSearch}
              options={logic.clientOptions}
              loading={logic.clientsLoading}
              selectedId={logic.selectedClientId}
              onSelect={logic.syncFormWithClient}
              onManual={logic.switchToManual}
            />

            <MemoForm 
              form={clientForm}
              setForm={setClientForm}
              disabled={logic.fieldsDisabled}
              status={logic.participantStatus}
              setStatus={logic.setParticipantStatus}
              client={logic.selectedClient}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}