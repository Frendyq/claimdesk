export interface ClientDirectoryItem {
  client_id: number;
  full_name: string;
  phone: string;
  iin: string;
  email: string;
  vehicle_info: string;
  vehicle_location: string;
  has_account?: boolean;
}

export interface ClientFormState {
  client_id?: number | null;
  full_name?: string | null;
  phone?: string | null;
  iin?: string | null;
  email?: string | null;
  vehicle_info?: string | null;
  vehicle_location?: string | null;
  has_account?: boolean | null;
}

export interface ClientPayload {
  full_name: string;
  phone: string;
  iin: string;
  email: string;
  vehicle_info: string;
  vehicle_location: string;
}

export const EMPTY_CLIENT_FORM: Readonly<ClientPayload & { has_account: false }> = {
  full_name: '',
  phone: '',
  iin: '',
  email: '',
  vehicle_info: '',
  vehicle_location: '',
  has_account: false,
};

function normalizeText(value: string | null | undefined): string {
  return value?.trim() ?? '';
}

function isClientDirectoryItem(value: unknown): value is ClientDirectoryItem {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const client = value as Partial<ClientDirectoryItem>;
  return typeof client.client_id === 'number';
}

export function createEmptyClientForm(): ClientFormState {
  return { ...EMPTY_CLIENT_FORM };
}

export function normalizeClientDirectoryResponse(response: unknown): ClientDirectoryItem[] {
  return Array.isArray(response) ? response.filter(isClientDirectoryItem) : [];
}

export function resolveSelectedClient(
  selectedClientId: number | null,
  clientOptions: readonly ClientDirectoryItem[],
  clientForm?: ClientFormState | null,
): ClientDirectoryItem | null {
  if (selectedClientId == null) {
    return null;
  }

  const fromList = clientOptions.find((client) => client.client_id === selectedClientId);
  if (fromList) {
    return fromList;
  }

  if (clientForm?.client_id === selectedClientId) {
    return {
      client_id: selectedClientId,
      full_name: normalizeText(clientForm.full_name),
      phone: normalizeText(clientForm.phone),
      iin: normalizeText(clientForm.iin),
      email: normalizeText(clientForm.email),
      vehicle_info: normalizeText(clientForm.vehicle_info),
      vehicle_location: normalizeText(clientForm.vehicle_location),
      has_account: Boolean(clientForm.has_account),
    };
  }

  return null;
}

export function shouldDisableClientFields(manualMode: boolean, selectedClientId: number | null): boolean {
  return !manualMode && selectedClientId != null;
}

export function syncClientFormWithDirectory(client: ClientDirectoryItem): ClientFormState {
  return {
    client_id: client.client_id,
    full_name: normalizeText(client.full_name),
    phone: normalizeText(client.phone),
    iin: normalizeText(client.iin),
    email: normalizeText(client.email),
    vehicle_info: normalizeText(client.vehicle_info),
    vehicle_location: normalizeText(client.vehicle_location),
    has_account: Boolean(client.has_account),
  };
}

export function buildClientPayload(clientForm?: ClientFormState | null): ClientPayload {
  return {
    full_name: normalizeText(clientForm?.full_name),
    phone: normalizeText(clientForm?.phone),
    iin: normalizeText(clientForm?.iin),
    email: normalizeText(clientForm?.email),
    vehicle_info: normalizeText(clientForm?.vehicle_info),
    vehicle_location: normalizeText(clientForm?.vehicle_location),
  };
}

export function resolveParticipantOrder(participantStatus: string): string {
  const status = participantStatus.trim().toUpperCase();

  if (!status) {
    return '';
  }

  return status === 'ВИНОВНИК' ? 'ПЕРВЫЙ' : 'ВТОРОЙ';
}

export function buildParticipantPayload(
  clientId: number,
  participantStatus: string,
  payload: ClientPayload,
) {
  return {
    client_id: clientId,
    participant_status: participantStatus,
    participant_order: resolveParticipantOrder(participantStatus),
    full_name: payload.full_name,
    iin: payload.iin,
    email: payload.email,
    owner_name: payload.full_name,
    vehicle_info: payload.vehicle_info,
    vehicle_location: payload.vehicle_location,
    contact_phone: payload.phone,
  };
}
