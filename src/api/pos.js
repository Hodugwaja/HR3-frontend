import { request, api, USE_MOCK } from './client.js';
import { fetchRoster } from './rosterApi.js';

import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';

// 일반 주문 API와 분리된 999 전용 API입니다. 서버 응답이 화면 상태의 기준입니다.
export function createPosApi(send = request, getRoster = fetchRoster) {
  return {
    getStatus: () => send('/pos/status'),
    getOrderResult: (ordersNumber) => send(`/pos/orders/${ordersNumber}/result`),
    getRoster,
    confirmOrder: (ordersNumber) => send(`/pos/orders/${encodeURIComponent(ordersNumber)}/confirm`, 'POST', { ordersConfrim: ORDERS_CONFRIM.CONFIRMED }),
    requestCorrection: (ordersNumber) => send(`/pos/orders/${encodeURIComponent(ordersNumber)}/confirm`, 'POST', { ordersConfrim: ORDERS_CONFRIM.EDITING }),
    changePayment: (ordersNumber, ordersPurchaseType) => send(`/pos/orders/${encodeURIComponent(ordersNumber)}/payment`, 'PATCH', { ordersPurchaseType }),
    completeOrder: (ordersNumber) => send(`/pos/orders/${encodeURIComponent(ordersNumber)}/complete`, 'POST'),
  };
}

// 실제 POS도 동일한 주문 수정/조회 API를 사용합니다.
export const posApi = USE_MOCK ? createPosApi() : {
  getStatus: api.getPosStatus,
  getOrderResult: api.orderDetails,
  getRoster: fetchRoster,
  async confirmOrder(ordersNumber) {
    await api.confirmOrder(ordersNumber, ORDERS_CONFRIM.CONFIRMED);
    return api.getPosStatus();
  },
  async requestCorrection(ordersNumber) {
    await api.confirmOrder(ordersNumber, ORDERS_CONFRIM.EDITING);
    return api.getPosStatus();
  },
};
