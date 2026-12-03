import keycloak from '../keycloak';
import {
  buildApiUrl,
  createBearerHeaders,
  createJsonHeaders,
  createJsonRequestInit,
  createPublicJsonRequestInit,
  createPublicMultipartRequestInit,
  createUploadRequestInit,
  getApiBaseUrl,
  handleApiResponse,
  handleBlobResponse,
} from './api-utils.js';

const BASE = getApiBaseUrl(import.meta.env.VITE_API_URL);

export const api = {
  get: <T = any>(p: string, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      headers: createJsonHeaders(keycloak.token),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  post: <T = any>(p: string, b?: unknown, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createJsonRequestInit('POST', keycloak.token, b),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  put: <T = any>(p: string, b: unknown, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createJsonRequestInit('PUT', keycloak.token, b),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  patch: <T = any>(p: string, b: unknown, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createJsonRequestInit('PATCH', keycloak.token, b),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  delete: <T = any>(p: string, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      method: 'DELETE',
      headers: createJsonHeaders(keycloak.token),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  postPublic: <T = any>(p: string, b: unknown, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createPublicJsonRequestInit(b),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  postPublicMultipart: <T = any>(
    p: string,
    fields: Record<string, string>,
    files: File[],
    init?: RequestInit,
  ): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createPublicMultipartRequestInit(fields, files),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  uploadFile: <T = any>(p: string, file: File, docType?: string, init?: RequestInit): Promise<T> =>
    fetch(buildApiUrl(BASE, p), {
      ...createUploadRequestInit(keycloak.token, file, docType),
      ...init,
    }).then((response) => handleApiResponse<T>(response) as Promise<T>),

  downloadFile: (p: string, init?: RequestInit): Promise<Blob> =>
    fetch(buildApiUrl(BASE, p), {
      headers: createBearerHeaders(keycloak.token),
      ...init,
    }).then(handleBlobResponse),
};

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
