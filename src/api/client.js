import { mockRequest } from './mock.js';
import { createBackendClient, readBackendResponse, BACKEND_PROFILE } from './backendClient.js';
import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';
import { resolveEndpoint } from './backendContract.js';

export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || '/api/af3').replace(/\/+$/, '');
export const USE_MOCK = import.meta.env?.VITE_USE_MOCK !== 'false';

// Mock 계약은 기존과 동일합니다. 실제 서버 계약은 backendContract.js를 따릅니다.
const backend = createBackendClient({ baseUrl: API_BASE_URL });

export async function request(path, method = 'GET', body) {
  if (USE_MOCK) return mockRequest(path, method, body);
  return backend.request(path, method, body);
}

// 아직 화면에 연결되지 않은 API를 명시적으로 호출할 때 사용합니다.
export function callBackend(key, options) {
  if (USE_MOCK) throw new Error('이 API는 아직 Mock에서 지원하지 않습니다.');
  return backend.call(key, options);
}

export const readJsonResponse = readBackendResponse;
// 요청 함수를 주입하면 실제 서버 없이 API 계약을 검사할 수 있습니다.
export function createApi(send = request) {
  return {
    login: ({ staffId, staffPassword }) => send('/auth/login', 'POST', { staffId, staffPassword }),
    session: () => send('/auth/session'),
    logout: () => send('/auth/logout', 'POST'),
    password: ({ currentStaffPassword, newStaffPassword }) => send('/auth/password', 'PATCH', { currentStaffPassword, newStaffPassword }),
    products: () => send('/products'),
    productDetails: (productNumber) => send(`/products/${productNumber}/items`),
    updateProductItem: (productItemNumber, values) => send(`/products/${productItemNumber}`, 'PATCH', values),
    applyStock: (productNumber) => send('/products/apply', 'POST', { productNumber }),
    participantSns: (staffId) => send(`/participants/${encodeURIComponent(staffId)}/sns`),
    updateStaffStatus: (staffId, staffStatus) => send(`/participants/${encodeURIComponent(staffId)}`, 'PATCH', { staffStatus }),
    orders: () => send('/orders'),
    deleteOrder: (ordersNumber) => send(`/orders/${ordersNumber}`, 'DELETE'),
    returnOrder: (ordersNumber) => send(`/orders/${ordersNumber}/return`, 'POST', { ordersConfrim: 0 }),
    // 재고는 Product가 아닌 Product_Item 단위로 수정합니다.
    stock: (productItemNumber, productItemLeft) => send(`/products/${productItemNumber}`, 'PATCH', { productItemLeft }),
    staff: () => send('/staff'),
    participants: () => send('/participants'),
    // Event_Staff의 복합 PK: staffId + eventNumber
    participant: (staffId, { eventNumber, eventStaffStatus }) => send(`/participants/${encodeURIComponent(staffId)}`, 'PATCH', { eventNumber, eventStaffStatus }),
    order: (ordersContents) => send('/orders', 'POST', { ordersContents, ordersConfrim: ORDERS_CONFRIM.REQUESTED }),
    deleteOrderContents: (ordersNumber) => send(`/orders/${ordersNumber}/contents`, 'DELETE'),
    insertOrderContents: (ordersNumber, ordersContents) => send(`/orders/${ordersNumber}/contents`, 'POST', { ordersContents, ordersConfrim: ORDERS_CONFRIM.REQUESTED }),
    orderDetails: (ordersNumber) => send(`/orders/${ordersNumber}`),
    payment: (ordersNumber, ordersPurchaseType) => send(`/orders/${ordersNumber}/payment`, 'PATCH', { ordersPurchaseType }),
    complete: (ordersNumber) => send(`/orders/${ordersNumber}/complete`, 'POST'),
    cancel: (ordersNumber) => send(`/orders/${ordersNumber}/cancel`, 'POST'),
  };
}

export const api = createApi();

// 두 경로가 모두 설정되어 있는지 확인한 다음에만 삭제를 시작합니다.
// 삭제 성공 후 삽입 실패 시 같은 주문번호로 다시 시도할 수 있습니다.
export async function replaceOrderContents(ordersNumber, ordersContents) {
  if (!USE_MOCK) {
    const params = { ordersNumber };
    resolveEndpoint('deleteOrderContents', { params, profile: BACKEND_PROFILE });
    resolveEndpoint('orderContent', { params, profile: BACKEND_PROFILE, body: { ordersContents, ordersConfrim: ORDERS_CONFRIM.REQUESTED } });
  }
  await api.deleteOrderContents(ordersNumber);
  return api.insertOrderContents(ordersNumber, ordersContents);
}

// 옵션을 모두 갱신한 후 Product 헤더 재고 반영 API를 한 번 호출합니다.
export async function saveProductStock(productNumber, items) {
  if (!USE_MOCK) {
    for (const item of items) resolveEndpoint('stock', { params: { productItemNumber: item.productItemNumber }, profile: BACKEND_PROFILE });
    resolveEndpoint('applyStock', { profile: BACKEND_PROFILE });
  }
  for (const { productItemNumber, ...values } of items) await api.updateProductItem(productItemNumber, values);
  return api.applyStock(productNumber);
}

// V7에서는 이전 미결제 주문 전체 삭제 후 새 헤더/상세를 생성합니다.
export async function replaceWholeOrder(ordersNumber, contents, actions = api) {
  if (!USE_MOCK) {
    resolveEndpoint('deleteOrder', { params: { ordersNumber }, profile: BACKEND_PROFILE });
    resolveEndpoint('order', { profile: BACKEND_PROFILE });
  }
  if (ordersNumber != null) await actions.deleteOrder(ordersNumber);
  return actions.order(contents);
}

// 제품 헤더와 옵션 API가 분리되어 있어도 화면은 동일한 DB 필드를 사용합니다.
export async function fetchCatalog(actions = api) {
  const products = await actions.products();
  if (!Array.isArray(products)) throw new Error('재고 응답은 배열이어야 합니다.');
  if (products.every(row => row.productItemNumber != null)) return products;
  if (products.some(row => row.productItemNumber != null)) throw new Error('재고 응답에서 제품과 옵션 형식이 혼합되어 있습니다.');
  const groups = await Promise.all(products.map(async product => {
    const items = await actions.productDetails(product.productNumber);
    if (!Array.isArray(items)) throw new Error('제품 옵션 응답은 배열이어야 합니다.');
    return items.map(item => ({ ...product, ...item, productNumber: product.productNumber }));
  }));
  return groups.flat();
}
