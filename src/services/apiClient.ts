import { env } from '@/config/env';
import { ApiRequestError, type ApiErrorPayload } from '@/types/api';

interface RequestOptions {
  auth?: boolean;
  headers?: Record<string, string>;
  body?: unknown;
  signal?: AbortSignal;
  idempotencyKey?: string;
  skipAuthRefresh?: boolean;
  timeoutMs?: number;
}

interface UploadFileOptions {
  auth?: boolean;
  signal?: AbortSignal;
  skipAuthRefresh?: boolean;
  timeoutMs?: number;
  fieldName?: string;
  mimeType?: string;
}

interface AuthBridge {
  generation?: () => number;
  getAccessToken?: () => string | null;
  refreshAccessToken?: () => Promise<string | null>;
  clearAuth?: () => void | Promise<void>;
}

const authBridge: AuthBridge = {};

export function configureApiClient(bridge: AuthBridge): void {
  Object.assign(authBridge, bridge);
}

function resolveUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint))
    throw new ApiRequestError('Endereço de API inválido.', 400);
  return `${env.apiBaseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
}

async function parseBody<T>(response: Response): Promise<T | null> {
  if (response.status === 204) return null;
  const raw = await response.text();
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    if (response.ok) throw new ApiRequestError('Resposta inválida do servidor.', 502);
    return null;
  }
}

function toErrorForStatus(status: number, payload: ApiErrorPayload | null): ApiRequestError {
  if (status === 422 && payload) {
    const fields =
      (payload as ApiErrorPayload & { errors?: Record<string, unknown> }).errors ??
      payload.error?.details;
    const first = Object.values(fields ?? {}).find(
      (v) => Array.isArray(v) && typeof v[0] === 'string',
    );
    if (Array.isArray(first))
      return new ApiRequestError(first[0], 422, payload.error?.type, fields);
  }
  if (status === 429)
    return new ApiRequestError('Muitas tentativas. Aguarde um momento e tente de novo.', 429);
  if (status >= 500)
    return new ApiRequestError(
      'Serviço temporariamente indisponível. Tente novamente.',
      status,
    );
  const fallback =
    status === 401
      ? 'Sua sessão expirou. Entre novamente para continuar.'
      : status === 403
        ? 'Você não tem permissão para realizar esta ação.'
        : status === 404
          ? 'Registro não encontrado.'
          : status === 422
            ? 'Revise os dados informados e tente novamente.'
            : 'Não foi possível concluir a solicitação.';

  return new ApiRequestError(
    (typeof payload?.message === 'string' && payload.message.trim()) || fallback,
    status,
    payload?.error?.type,
    payload?.error?.details,
  );
}

function toError(response: Response, payload: ApiErrorPayload | null): ApiRequestError {
  return toErrorForStatus(response.status, payload);
}

async function request<T>(
  method: string,
  endpoint: string,
  options: RequestOptions = {},
  didRetry = false,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };
  const shouldUseAuth = options.auth ?? true;
  const token = shouldUseAuth ? authBridge.getAccessToken?.() : null;

  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.idempotencyKey) headers['X-Idempotency-Key'] = options.idempotencyKey;

  const init: RequestInit = {
    method,
    headers,
    signal: options.signal,
  };

  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      init.body = options.body;
    } else {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
  }

  const generation = authBridge.generation?.();
  function checkSession() {
    if (shouldUseAuth && generation !== authBridge.generation?.())
      throw new ApiRequestError(
        'A conta mudou. Abra a tela novamente.',
        401,
        'session_changed',
      );
    if (options.signal?.aborted)
      throw Object.assign(new Error('Operação cancelada.'), { name: 'AbortError' });
  }
  checkSession();
  const timeout = options.timeoutMs ?? (init.body instanceof FormData ? 120000 : 25000);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, timeout);
  let response: Response;
  let payload: ApiErrorPayload | T | null;
  try {
    response = await fetch(resolveUrl(endpoint), { ...init, signal: controller.signal });
    payload = await parseBody<ApiErrorPayload | T>(response);
  } catch (e) {
    checkSession();
    if (e instanceof ApiRequestError) throw e;
    throw new ApiRequestError(
      controller.signal.aborted
        ? 'O servidor demorou a responder. Verifique a conexão.'
        : 'Sem conexão com o servidor. Verifique sua internet.',
      0,
      controller.signal.aborted ? 'timeout' : 'network',
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
  checkSession();
  if (response.status === 401 && token && !options.skipAuthRefresh) {
    const current = authBridge.getAccessToken?.();
    if (!didRetry) {
      const next = current !== token ? current : await authBridge.refreshAccessToken?.();
      checkSession();
      if (next && next === authBridge.getAccessToken?.())
        return request<T>(method, endpoint, options, true);
    }
    if (token === authBridge.getAccessToken?.()) await authBridge.clearAuth?.();
  }

  if (!response.ok) {
    throw toError(response, payload as ApiErrorPayload | null);
  }

  if (payload === null && method === 'GET')
    throw new ApiRequestError('Resposta vazia do servidor.', 502);
  return (payload as T) ?? (undefined as T);
}

async function uploadFile<T>(
  endpoint: string,
  fileUri: string,
  options: UploadFileOptions = {},
  didRetry = false,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const shouldUseAuth = options.auth ?? true;
  const token = shouldUseAuth ? authBridge.getAccessToken?.() : null;

  if (token) headers.Authorization = `Bearer ${token}`;

  const generation = authBridge.generation?.();
  function checkSession() {
    if (shouldUseAuth && generation !== authBridge.generation?.())
      throw new ApiRequestError(
        'A conta mudou. Abra a tela novamente.',
        401,
        'session_changed',
      );
    if (options.signal?.aborted)
      throw Object.assign(new Error('Operação cancelada.'), { name: 'AbortError' });
  }

  checkSession();
  const timeout = options.timeoutMs ?? 180000;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, timeout);
  let result: { status: number; body: string };

  try {
    const { File, UploadType } = await import('expo-file-system');
    const file = new File(fileUri);
    result = await file.upload(resolveUrl(endpoint), {
      uploadType: UploadType.MULTIPART,
      fieldName: options.fieldName ?? 'file',
      mimeType: options.mimeType,
      headers,
      sessionType: 'foreground',
      signal: controller.signal,
    });
  } catch (error) {
    checkSession();
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError(
      controller.signal.aborted
        ? 'O servidor demorou a responder. Verifique a conexão.'
        : 'Sem conexão com o servidor. Verifique sua internet.',
      0,
      controller.signal.aborted ? 'timeout' : 'network',
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }

  checkSession();

  let payload: ApiErrorPayload | T | null = null;
  if (result.body.trim()) {
    try {
      payload = JSON.parse(result.body) as ApiErrorPayload | T;
    } catch {
      if (result.status >= 200 && result.status < 300)
        throw new ApiRequestError('Resposta inválida do servidor.', 502);
    }
  }

  if (result.status === 401 && token && !options.skipAuthRefresh) {
    const current = authBridge.getAccessToken?.();
    if (!didRetry) {
      const next = current !== token ? current : await authBridge.refreshAccessToken?.();
      checkSession();
      if (next && next === authBridge.getAccessToken?.())
        return uploadFile<T>(endpoint, fileUri, options, true);
    }
    if (token === authBridge.getAccessToken?.()) await authBridge.clearAuth?.();
  }

  if (result.status < 200 || result.status >= 300)
    throw toErrorForStatus(result.status, payload as ApiErrorPayload | null);
  if (payload === null)
    throw new ApiRequestError('Resposta vazia do servidor.', 502);

  return payload as T;
}

export const apiClient = {
  get<T>(endpoint: string, options?: Omit<RequestOptions, 'body'>) {
    return request<T>('GET', endpoint, options);
  },
  post<T>(endpoint: string, body?: unknown, options?: RequestOptions) {
    return request<T>('POST', endpoint, { ...options, body });
  },
  put<T>(endpoint: string, body?: unknown, options?: RequestOptions) {
    return request<T>('PUT', endpoint, { ...options, body });
  },
  patch<T>(endpoint: string, body?: unknown, options?: RequestOptions) {
    return request<T>('PATCH', endpoint, { ...options, body });
  },
  delete<T>(endpoint: string, options?: Omit<RequestOptions, 'body'>) {
    return request<T>('DELETE', endpoint, options);
  },
  uploadFile<T>(endpoint: string, fileUri: string, options?: UploadFileOptions) {
    return uploadFile<T>(endpoint, fileUri, options);
  },
};
