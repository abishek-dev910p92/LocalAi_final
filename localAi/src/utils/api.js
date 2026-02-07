import { getAuthToken } from './authStorage';

// Base API URL
export const API_BASE = 'http://localhost:5000';

// Default timeout (10 seconds). You can override via environment variables if desired.
const API_TIMEOUT_MS = parseInt(import.meta.env.VITE_API_TIMEOUT_MS || '10000', 10);

function effectiveApiBase() {
  // Use full backend URL in development to avoid CORS issues
  if (import.meta.env.PROD && API_BASE.startsWith('http://')) {
    return API_BASE.replace(/^http:\/\//, 'https://');
  }
  return API_BASE;
}

export class ApiError extends Error {
  constructor({ status, message, data }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const jsonHeaders = (extraHeaders) => {
  const h = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (token) h.Authorization = `Bearer ${token}`;
  return { ...h, ...(extraHeaders || {}) };
};

async function readResponseBody(res) {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const text = await res.text();
  if (!isJson) {
    return { isJson: false, data: text };
  }
  if (!text) {
    return { isJson: false, data: '' };
  }
  try {
    const json = JSON.parse(text);
    return { isJson: true, data: json };
  } catch (err) {
    console.error('Failed to parse JSON response body:', err);
    return { isJson: false, data: text };
  }
}

function errorMessageFromPayload(payload) {
  if (!payload) return 'Request failed';
  if (typeof payload === 'string') return payload || 'Request failed';
  if (payload.message) return payload.message;
  if (Array.isArray(payload.errors) && payload.errors.length) {
    const first = payload.errors[0];
    if (first?.msg) return first.msg;
  }
  return 'Request failed';
}

export async function apiRequest(
  path,
  { method = 'GET', body, headers, timeoutMs = API_TIMEOUT_MS } = {}
) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? setTimeout(() => {
        controller.abort();
      }, timeoutMs)
    : null;

  let res;
  try {
    res = await fetch(`${effectiveApiBase()}${path}`, {
      method,
      headers: jsonHeaders(headers),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller ? controller.signal : undefined,
    });
  } catch (err) {
    if (timeoutId) clearTimeout(timeoutId);
    const isAbort =
      err?.name === 'AbortError' ||
      err?.code === 'ABORT_ERR' ||
      String(err?.message || '').toLowerCase().includes('abort');
    if (isAbort) {
      throw new ApiError({ status: 0, message: 'Request timed out', data: null });
    }
    throw err;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const parsed = await readResponseBody(res);
  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      message: errorMessageFromPayload(parsed.data),
      data: parsed.data,
    });
  }

  return parsed.data;
}

export async function apiGet(path) {
  return apiRequest(path);
}

export async function apiPost(path, body) {
  return apiRequest(path, { method: 'POST', body });
}

export async function apiPut(path, body) {
  return apiRequest(path, { method: 'PUT', body });
}

export async function apiDelete(path) {
  return apiRequest(path, { method: 'DELETE' });
}