'use client';

import { useState, useEffect, useMemo, useCallback, type Dispatch, type SetStateAction } from 'react';
import { api } from '../../../../services/api';
import type { Case } from '../../../../types';
import type { Participant } from '../CaseParticipants';
import {
  buildClientPayload,
  buildParticipantPayload,
  createEmptyClientForm,
  normalizeClientDirectoryResponse,
  resolveSelectedClient,
  shouldDisableClientFields,
  syncClientFormWithDirectory,
} from './client-form-utils.js';
import type { ClientDirectoryItem, ClientFormState } from './client-form-utils.js';

export type { ClientDirectoryItem, ClientFormState } from './client-form-utils.js';
export { EMPTY_CLIENT_FORM } from './client-form-utils.js';

export function useClientLogic(
  cas: Case,
  id: string,
  participants: Participant[],
  clientForm: ClientFormState,
  setClientForm: Dispatch<SetStateAction<ClientFormState>>,
  setShowClientModal: (show: boolean) => void,
  load: () => Promise<void>
) {
  const [clientSaving, setClientSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [clientOptions, setClientOptions] = useState<ClientDirectoryItem[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  
  const [manualMode, setManualMode] = useState<boolean>(!Boolean(clientForm?.has_account));
  const [selectedClientId, setSelectedClientId] = useState<number | null>(clientForm?.client_id ?? cas.client_id ?? null);

  // Мемоизируем связанного участника
  const linkedParticipant = useMemo(
    () => participants.find((p) => p.client_id === cas.client_id) ?? null,
    [participants, cas.client_id]
  );

  const [participantStatus, setParticipantStatus] = useState<string>(linkedParticipant?.participant_status ?? '');

  // Синхрон статуса при изменении участника
  useEffect(() => {
    if (linkedParticipant) {
      setParticipantStatus(linkedParticipant.participant_status);
    }
  }, [linkedParticipant]);

  // Глобальный поиск с дебаунсом 
  useEffect(() => {
    if (!search.trim()) {
      setClientOptions([]);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setClientsLoading(true);
      try {
        const response = await api.get(`/clients?q=${encodeURIComponent(search.trim())}`);
        if (active) setClientOptions(normalizeClientDirectoryResponse(response));
      } catch (e) {
        if (active) setClientOptions([]);
      } finally {
        if (active) setClientsLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search]);

  // Мемоизируем выбранного клиента для пропсов ClientForm
  const selectedClient = useMemo(() => {
    return resolveSelectedClient(selectedClientId, clientOptions, clientForm);
  }, [clientForm, clientOptions, selectedClientId]);

  const fieldsDisabled = useMemo(() => 
    shouldDisableClientFields(manualMode, selectedClientId)
  , [manualMode, selectedClientId]);

  // Оборачиваем колбэки в useCallback
  const syncFormWithClient = useCallback((client: ClientDirectoryItem) => {
    setSelectedClientId(client.client_id);
    setManualMode(!Boolean(client.has_account));
    setSearch(client.full_name);
    setClientForm(syncClientFormWithDirectory(client));
  }, [setClientForm]);

  const switchToManual = useCallback(() => {
    setSelectedClientId(null);
    setManualMode(true);
    setSearch('');
    setClientForm(createEmptyClientForm());
  }, [setClientForm]);

  const handleSave = useCallback(async () => {
    if (!participantStatus) {
      alert('⚠️ Выберите роль клиента (Виновник/Потерпевший)');
      return;
    }

    setClientSaving(true);
    try {
      const payload = buildClientPayload(clientForm);
      let clientId = selectedClientId ?? cas.client_id;

      // 1. Создаем или обновляем профиль клиента
      if (clientId) {
        await api.put(`/clients/${clientId}`, payload);
      } else {
        const res = await api.post('/clients', payload);
        clientId = (res as { client_id: number }).client_id;
      }

      // 2. Привязываем клиента к делу (если новый)
      if (cas.client_id !== clientId) {
        await api.put(`/cases/${id}`, { ...cas, client_id: clientId });
      }

      // 3. Создаем/обновляем запись участника (Participant)
      await api.post(`/cases/${id}/participants`, buildParticipantPayload(clientId, participantStatus, payload));

      // 4. Финалим
      await load();
      setShowClientModal(false);
    } catch (e: any) {
      console.error('Save error:', e);
      alert('❌ Ошибка сохранения: ' + (e.response?.data?.message || e.message));
    } finally {
      setClientSaving(false);
    }
  }, [participantStatus, selectedClientId, cas, id, clientForm, load, setShowClientModal]);

  return {
    search, setSearch,
    clientOptions, clientsLoading,
    selectedClient, selectedClientId,
    fieldsDisabled, participantStatus, setParticipantStatus,
    clientSaving,
    syncFormWithClient, switchToManual, handleSave
  };
}