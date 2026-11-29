import axios from 'axios';
import { ERROR_CODES } from '../constants/enums.js';

let tokenGetter = () => null;
let unauthorizedHandler = null;

/**
 * Registers the function used by the request interceptor to read the active JWT.
 * @param {() => string | null} getter
 */
export function setTokenGetter(getter) {
  tokenGetter = typeof getter === 'function' ? getter : () => null;
}

/**
 * Returns the current auth token from the registered getter.
 * @returns {string | null}
 */
export function getAuthToken() {
  return tokenGetter?.() ?? null;
}

/**
 * Registers the callback invoked on HTTP 401 session expiry / unauthenticated errors.
 * @param {(error: ApiError) => void} handler
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

/**
 * Invokes the registered HTTP 401 handler (used by Axios interceptor and mock auth guard).
 * @param {ApiError} error
 */
export function notifyUnauthorized(error) {
  if (unauthorizedHandler) {
    unauthorizedHandler(error);
  }
}

/**
 * Normalized API error matching { code, message, fields, status }.
 */
export class ApiError extends Error {
  /**
   * @param {{ code: string, message: string, fields?: Record<string, string> | null, status?: number | null }} params
   */
  constructor({ code, message, fields = null, status = null }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.fields = fields;
    this.status = status;
  }
}

/**
 * Normalizes successful API responses from { success: true, data, meta? } to { data, meta }.
 * @param {import('axios').AxiosResponse} response
 * @returns {{ data: any, meta: any }}
 */
export function normalizeResponse(response) {
  const payload = response?.data;

  if (payload && typeof payload === 'object' && 'success' in payload) {
    if (payload.success) {
      return {
        data: payload.data,
        meta: payload.meta ?? null,
      };
    }

    throw normalizeError({
      response: {
        status: response.status,
        data: payload,
      },
    });
  }

  return {
    data: payload,
    meta: null,
  };
}

/**
 * Normalizes Axios or API contract errors into { code, message, fields, status }.
 * @param {any} error
 * @returns {ApiError}
 */
export function normalizeError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  const status = error?.response?.status ?? null;
  const payload = error?.response?.data;
  const contractError = payload?.error;

  if (contractError && typeof contractError === 'object') {
    return new ApiError({
      code: contractError.code || ERROR_CODES.SERVER_ERROR,
      message:
        contractError.message || 'Something went wrong. Please try again.',
      fields: contractError.fields ?? null,
      status,
    });
  }

  if (error?.code === 'ECONNABORTED') {
    return new ApiError({
      code: ERROR_CODES.SERVER_ERROR,
      message: 'Request timed out. Please try again.',
      fields: null,
      status,
    });
  }

  if (!error?.response) {
    return new ApiError({
      code: ERROR_CODES.SERVER_ERROR,
      message: 'Unable to reach the server. Please check your connection.',
      fields: null,
      status: null,
    });
  }

  return new ApiError({
    code: ERROR_CODES.SERVER_ERROR,
    message: error?.message || 'Unexpected server error.',
    fields: null,
    status,
  });
}

export const apiClient = axios.create({
  baseURL: (import.meta.env ? import.meta.env.VITE_API_BASE_URL : '') || '',
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = tokenGetter?.();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (config.data instanceof FormData && config.headers) {
    delete config.headers['Content-Type'];
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => normalizeResponse(response),
  (error) => {
    const normalized = normalizeError(error);

    const isSessionExpired =
      normalized.status === 401 &&
      normalized.code !== ERROR_CODES.INVALID_CREDENTIALS;
    const isDeactivatedSession =
      normalized.status === 403 &&
      normalized.code === ERROR_CODES.ACCOUNT_DEACTIVATED &&
      Boolean(getAuthToken());

    if ((isSessionExpired || isDeactivatedSession) && unauthorizedHandler) {
      unauthorizedHandler(normalized);
    }

    return Promise.reject(normalized);
  },
);
