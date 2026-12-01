import { mockRequest } from './mock.js';
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false';

// 실제 서버 연결 시 .env에서 mock을 끄면 모든 요청이 fetch로 전환됩니다.
export async function request(path, method = 'GET', body) {

  // Mock 모드라면 가상 백엔드 사용
  if (USE_MOCK) {
    return mockRequest(path, method, body);
  }

  // 실제 백엔드에 요청
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,

    // 로그인 세션 쿠키 사용
    credentials: 'include',

    headers: body === undefined
      ? {}
      : { 'Content-Type': 'application/json' },

    // 전달할 데이터를 JSON 문자열로 변환
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
  });

  // 비로그인 상태라면 null 반환
  if (path === '/auth/session' && response.status === 401) {
    return null;
  }

  // 백엔드 응답 처리
  return readJsonResponse(response);
}

// 공통 HTTP 오류 처리 및 JSON 변환
export async function readJsonResponse(response) {
  if (!response.ok) throw new Error(`요청 실패 (${response.status})`);
  return response.status === 204 ? null : response.json();
}
export const api = {
  login: (body) => request('/auth/login', 'POST', body),
  session: () => request('/auth/session'),
  logout: () => request('/auth/logout', 'POST'),
  password: (body) => request('/auth/password', 'PATCH', body),
  products: () => request('/pay/process/content'),
  stock: (id, stock) => request(`/products/${id}`, 'PATCH', { stock }),
  staff: () => request('/staff/read'),
  participants: () => request('/participants'),
  participant: (id, body) => request(`/participants/${id}`, 'PATCH', body),
  order: (items) => request('/orders', 'POST', { items }),
  orderDetails: (id) => request(`/orders/${id}`),
  payment: (id, method) => request(`/orders/${id}/payment`, 'PATCH', { method }),
  complete: (id) => request(`/orders/${id}/complete`, 'POST'),
  cancel: (id) => request(`/orders/${id}/cancel`, 'POST'),
};
