export const DEFAULT_API_BASE = 'http://localhost:8081';

export function getApiBaseUrl(value: string | undefined): string {
  const apiBase = value?.trim();
  return apiBase || DEFAULT_API_BASE;
}

export function buildApiUrl(base: string, path: string): string {
  return `${base}${path}`;
}

export function createBearerHeaders(token: string | null | undefined): HeadersInit {
  return {
    Authorization: `Bearer ${token ?? ''}`,
  };
}

export function createJsonHeaders(token: string | null | undefined): HeadersInit {
  return {
    ...createBearerHeaders(token),
    'Content-Type': 'application/json',
  };
}

export function createJsonRequestInit(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  token: string | null | undefined,
  body?: unknown,
): RequestInit {
  return {
    method,
    headers: createJsonHeaders(token),
    body: body != null ? JSON.stringify(body) : undefined,
  };
}

export function createPublicJsonRequestInit(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  };
}

export function createPublicMultipartRequestInit(
  fields: Record<string, string>,
  files: File[],
  fileField = 'documents',
): RequestInit {
  const formData = new FormData();

  Object.entries(fields).forEach(([key, value]) => {
    formData.append(key, value);
  });

  files.forEach((file) => {
    formData.append(fileField, file, file.name);
  });

  return {
    method: 'POST',
    body: formData,
  };
}

export function createUploadRequestInit(
  token: string | null | undefined,
  file: File,
  docType?: string,
): RequestInit {
  const formData = new FormData();
  formData.append('document', file, file.name);

  if (docType) {
    formData.append('doc_type', docType);
  }

  return {
    method: 'POST',
    headers: createBearerHeaders(token),
    body: formData,
  };
}

export async function handleApiResponse<T = any>(response: Response): Promise<T | null> {
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`${response.status}: ${text}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json() as Promise<T>;
}

export async function handleBlobResponse(response: Response): Promise<Blob> {
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`${response.status}: ${text}`);
  }

  return response.blob();
}
