import { resolveEndpoint, findLegacyEndpoint, UnconfiguredEndpointError } from './backendContract.js';
import { parseBearerLogin, readTokenSession, writeTokenSession, clearTokenSession, normalizeAccount } from './tokenSession.js';

const configuredProfile = import.meta.env?.VITE_BACKEND_PROFILE;
export const BACKEND_PROFILE = ['legacy', 'proposed'].includes(configuredProfile) ? configuredProfile : 'hr3';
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
  return data;
}

export function createBackendClient({ baseUrl, profile = BACKEND_PROFILE, authMode = AUTH_MODE, fetcher = (...args) => fetch(...args) }) {
  async function call(key, { params, body } = {}) {
    const session = authMode === 'bearer' ? readTokenSession() : null;
    // JWT 세션/로그아웃 전용 API가 없는 동안 탭의 로그인 표시만 복원합니다.
    // 서버 인증 성공을 뜻하지 않으며, 모든 보호 요청은 서버에서 검증해야 합니다.
    if (authMode === 'bearer' && key === 'session' && !session) return null;
    let route;
    try {
      route = resolveEndpoint(key, { params, body, profile });
    } catch (error) {
      if (authMode === 'bearer' && error instanceof UnconfiguredEndpointError) {
        if (key === 'session') return session?.account ?? null;
        if (key === 'logout') {
          clearTokenSession();
          return null;
        }
      }
      throw error;
    }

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
      if (route.mapResponse) data = route.mapResponse(data);
      if (key === 'login') {
        if (authMode === 'bearer') {
          const nextSession = parseBearerLogin(data);
          writeTokenSession(nextSession);
          return nextSession.account;
        }
        return normalizeAccount(data);
      }
      if (key === 'logout' && authMode === 'bearer') clearTokenSession();
      if (key === 'session') return data === null ? null : normalizeAccount(data);
      return data;
    } catch (error) {
      if (error.status === 401 && authMode === 'bearer' && key !== 'login') {
        clearTokenSession();
      }
      if (key === 'session' && error.status === 401) return null;
      throw error;
    }
  }

  function request(path, method = 'GET', body) {
    const { key, params } = findLegacyEndpoint(path, method);
    return call(key, { params, body });
  }
  return { call, request };
}
