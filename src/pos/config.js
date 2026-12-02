import { ORDERS_CONFRIM, normalizeOrder } from '../domain/orderConfirmation.js';

// POS 화면에서 사용하는 시간과 상태를 한 곳에서 관리합니다.
export const POS_MODE = Object.freeze({ IDLE: 0, CHECKOUT: 1 });
export const PAYMENT_METHOD = Object.freeze({ TRANSFER: 'TRANSFER', CASH: 'CASH' });
export const STATUS_INTERVAL_MS = 3000;
// 큰 기수 소개가 끝난 후 로스터 등장과 이동을 동시에 진행합니다.
export const NUMBER_INTRO_MS = 1600;
export const ROSTER_INTRO_MS = 1600;
export const ROSTER_TRAVEL_MS = 5000;
export const ROSTER_EXIT_MS = 1000;
// 5초 이동 후 1초 퇴장. 이동은 퇴장 중에도 계속됩니다.
export const ROSTER_DURATION_MS =
  NUMBER_INTRO_MS + ROSTER_TRAVEL_MS + ROSTER_EXIT_MS;
export const COUNT_DURATION_MS = 700;
export const TRIPLE_TAP_WINDOW_MS = 750;
export const DEFAULT_PORTRAIT = `${import.meta.env?.BASE_URL || '/'}images/default-staff.svg`;

// 서버에서 받은 파일명 또는 images/ 상대 경로를 public/images에 연결합니다.
// 외부 URL, 상위 폴더 접근은 허용하지 않습니다.
export function portraitUrl(path) {
  if (typeof path !== 'string' || !path.trim()) return DEFAULT_PORTRAIT;
  const relative = path.trim().replace(/^\/?images\//, '');
  const parts = relative.split('/');
  if (parts.some(part => !part || part === '.' || part === '..' || /[\\:%?#]/.test(part))) {
    return DEFAULT_PORTRAIT;
  }
  return `${import.meta.env?.BASE_URL || '/'}images/${parts.map(encodeURIComponent).join('/')}`;
}

export function nextPaymentMethod(ordersPurchaseType) {
  return ordersPurchaseType === PAYMENT_METHOD.CASH ? PAYMENT_METHOD.TRANSFER : PAYMENT_METHOD.CASH;
}

export function validateStatus(status) {
  if (status?.mode === POS_MODE.IDLE) return { mode: POS_MODE.IDLE, order: null };
  const order = normalizeOrder(status?.order);
  if (status?.mode !== POS_MODE.CHECKOUT || !Number.isInteger(order?.ordersNumber) || order.ordersNumber < 1 ||
      ![ORDERS_CONFRIM.REQUESTED, ORDERS_CONFRIM.CONFIRMED].includes(order.ordersConfrim) ||
      !Object.values(PAYMENT_METHOD).includes(order.ordersPurchaseType) ||
      typeof order.ordersRemittance !== 'boolean' || order.ordersRemittance ||
      !Array.isArray(order.ordersContents) || !Number.isFinite(order.ordersCost) ||
      order.ordersContents.some(content => !Array.isArray(content.ordersContentItems))) {
    throw new Error('서버의 POS 상태 응답 형식을 확인해주세요.');
  }
  return { ...status, order };
}
