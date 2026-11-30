import { API_BASE_URL, USE_MOCK, request, readJsonResponse } from './client.js';

// 참가자 정보, 개별 색상, 광선 방향 및 속도을 한 번의 GET 요청으로 받습니다.
// 테스트에서는 fetch를 주입할 수 있고 실제 운영에서는 브라우저 fetch를 사용합니다.
export async function fetchRoster({
  baseUrl = API_BASE_URL,
  useMock = USE_MOCK,
  fetcher = fetch,
} = {}) {
  if (useMock) {
    return request('/pos/roster');
  }

  const response = await fetcher(`${baseUrl}/pos/roster`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  const members = await readJsonResponse(response);
  if (!Array.isArray(members)) {
    throw new Error('참가자 명단 응답은 배열이어야 합니다.');
  }

  return members;
}
