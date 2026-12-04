import { API_BASE_URL, USE_MOCK, request } from './client.js';
import { createBackendClient } from './backendClient.js';

// 로스터도 공통 인증 및 실제 API 설정을 사용합니다.
export async function fetchRoster({
  baseUrl = API_BASE_URL,
  useMock = USE_MOCK,
  fetcher = (...args) => fetch(...args),
  query,
  authMode,
} = {}) {
  const members = useMock
    ? await request('/pos/roster')
    : await createBackendClient({ baseUrl, fetcher, authMode }).call('posMember', { query });

  if (!Array.isArray(members)) {
    throw new Error('참가자 명단 응답은 배열이어야 합니다.');
  }
  return members;
}
