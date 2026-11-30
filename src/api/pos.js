import { request } from './client';
import { fetchRoster } from './rosterApi.js';

// 일반 주문 API와 분리된 999 전용 API입니다. 서버 응답이 화면 상태의 기준입니다.
export const posApi = {
  getStatus: () => request('/pos/status'),
  getRoster: fetchRoster,
  confirmOrder: (id) => request(`/pos/orders/${encodeURIComponent(id)}/confirm`, 'POST'),
  changePayment: (id, method) => request(`/pos/orders/${encodeURIComponent(id)}/payment`, 'PATCH', { method }),
  completeOrder: (id) => request(`/pos/orders/${encodeURIComponent(id)}/complete`, 'POST'),
};
