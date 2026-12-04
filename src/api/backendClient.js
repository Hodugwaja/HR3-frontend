import { resolveEndpoint } from './backendContract.js';
import { parseBearerLogin, readTokenSession, writeTokenSession, clearTokenSession, normalizeAccount } from './tokenSession.js';

export const AUTH_MODE = import.meta.env?.VITE_AUTH_MODE === 'cookie' ? 'cookie' : 'bearer';

export class HttpError extends Error {
  constructor(status, message) {
    super(message || `요청 실패 (${status})`);
    this.name = 'HttpError';
    this.status = status;
  }
}

export async function readBackendResponse(response) {
  if (response.status === 204 && response.ok) return null;
  let data;
  try { data = await response.json(); }
  catch {
    if (!response.ok) throw new HttpError(response.status);
    throw new Error('백엔드 응답이 JSON 형식이 아닙니다.');
  }
  if (!response.ok) {
    const message = typeof data?.message === 'string' ? data.message : undefined;
    throw new HttpError(response.status, message);
  }

  console.log(data);
  return data;
}

export function createBackendClient({ baseUrl, authMode = AUTH_MODE, fetcher = (...args) => fetch(...args) }) {
  async function call(key, { query, body } = {}) {
    const session = authMode === 'bearer' ? readTokenSession() : null;
    // 로그인하지 않은 JWT 모드에서는 세션이 없습니다.
    if (authMode === 'bearer' && key === 'session' && !session) return null;
    const route = resolveEndpoint(key, { query, body });

    const headers = { Accept: 'application/json' };
    if (route.body !== undefined) {
      if (['GET', 'HEAD'].includes(route.method)) throw new Error('GET/HEAD 요청에는 body를 사용할 수 없습니다. query로 변환하세요.');
      headers['Content-Type'] = 'application/json';
    }
    if (authMode === 'bearer' && session && key !== 'login') {
      headers.Authorization = `Bearer ${session.token}`;
    }

    try {
      const response = await fetcher(`${baseUrl.replace(/\/+$/, '')}${route.path}`, {
        method: route.method,
        credentials: authMode === 'cookie' ? 'include' : 'omit',
        headers,
        body: route.body === undefined ? undefined : JSON.stringify(route.body),
        cache: 'no-store',
      });
      let data = await readBackendResponse(response);
      // 일부 서버는 data 객체로 응답을 감쌉니다. 로그인 원본은 토큰 처리에 전달합니다.
      if (key !== 'login') data = data?.data ?? data;
      if (key === 'login') {
        if (authMode === 'bearer') {
          const nextSession = parseBearerLogin(data);
          writeTokenSession(nextSession);
          return nextSession.account;
        }
        return normalizeAccount(data);
      }
      if (key === 'logout' && authMode === 'bearer') clearTokenSession();
      if (key === 'session') return data === null ? null : normalizeAccount(data.account ?? data.user ?? data);
      return data;
    } catch (error) {
      if (error.status === 401 && authMode === 'bearer' && key !== 'login') {
        clearTokenSession();
      }
      if (key === 'session' && error.status === 401) return null;
      throw error;
    }
  }

  return { call };
}
