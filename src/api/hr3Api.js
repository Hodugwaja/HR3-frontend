import { ORDERS_CONFRIM, normalizeOrder, readOrdersConfrim } from '../domain/orderConfirmation.js';
import { isRecordNumber, prepareOrderRegistration } from '../domain/orders.js';

// HR3-backend src/order/create.js, order.js 기준 (2026-12-08).
// 상품 조회가 Event_number = 1로 고정되어 있어 주문도 같은 행사를 사용합니다.
const EVENT_NUMBER = 1;
const EVENT_NAME = import.meta.env?.VITE_EVENT_NAME?.trim() || '휴머의 릴레이 창작단3';
function rows(data, label) {
  if (!Array.isArray(data)) throw new Error(`${label} 응답은 배열이어야 합니다.`);
  return data;
}

function single(data, label) {
  const value = Array.isArray(data) ? data.length === 1 ? data[0] : null : data;
  if (!value || typeof value !== 'object') throw new Error(`${label} 단일 객체 응답을 확인하세요.`);
  return value;
}

function numberFrom(data, field) {
  const row = Array.isArray(data) && data.length === 1 ? data[0] : data;
  // camelCase가 실제 백엔드 형식입니다. DB 표기 및 insertId도 호환합니다.
  const dbKey = row && typeof row === 'object'
    ? Object.keys(row).find(key => key.replaceAll('_', '').toLowerCase() === field.toLowerCase())
    : undefined;
  const value = typeof row === 'number' || typeof row === 'string'
    ? row : row?.[field] ?? (dbKey ? row[dbKey] : undefined) ?? row?.insertId;
  if (!isRecordNumber(value)) {
    throw new Error(`${field} 또는 insertId 응답이 필요합니다. 중복 생성 방지를 위해 서버 내역을 확인하세요.`);
  }
  return value;
}

function sameNumber(a, b) {
  return isRecordNumber(a) && isRecordNumber(b) && String(a) === String(b);
}

function normalizeHeader(header) {
  // 현재 조회 API의 오타(ordersRemiitance)를 기존 화면 필드로 변환합니다.
  const order = { ...header, ordersRemittance: header.ordersRemittance ?? header.ordersRemiitance };
  if (typeof order.ordersCost === 'string' && order.ordersCost.trim() && Number.isFinite(Number(order.ordersCost))) {
    order.ordersCost = Number(order.ordersCost);
  }
  // ordersConfrim이 누락된 경우 추측하지 않습니다. 서버에서 상태를 반환해야 합니다.
  return normalizeOrder(order);
}

// 주문 헤더, 물품, 옵션을 화면용 계층 구조로 결합합니다.
export function joinOrders(headers, contents, items) {
  return headers.map(header => normalizeHeader({
    ...header,
    ordersContents: contents.filter(content => sameNumber(content.ordersNumber, header.ordersNumber)).map(content => ({
      ...content,
      ordersContentItems: items.filter(item => sameNumber(item.ordersNumber, header.ordersNumber) && sameNumber(item.ordersContentNumber, content.ordersContentNumber)),
    })),
  }));
}

export function createHr3Api(call) {
  const getOrders = () => call('orders');
  const getOrdersContent = () => call('ordersContent');
  const getOrdersContentItem = () => call('ordersContentItem');
  
  const getOrdersHeader = () => call('orders');
  const getOrderHeader = ordersNumber => call('order', { query: { ordersNumber } });
  const getOrderContent = ordersNumber => call('orderContent', { query: { ordersNumber } });
  const getOrderContentItem = ordersNumber => call('orderContentItem', { query: { ordersNumber } });

  async function orderDetails(ordersNumber) {
    const header = single(await getOrderHeader(ordersNumber), '주문 헤더');
    if (!sameNumber(header.ordersNumber, ordersNumber)) throw new Error('요청한 거래번호와 응답 거래번호가 다릅니다.');
    if (Array.isArray(header.ordersContents)) return normalizeHeader(header);
    const [contents, items] = await Promise.all([getOrderContent(ordersNumber), getOrderContentItem(ordersNumber)]);
    return joinOrders([header], rows(contents, '주문 물품'), rows(items, '주문 옵션'))[0];
  }

  async function orders() {
    const headers = rows(await getOrdersHeader(), '전체 주문');
    if (headers.every(header => Array.isArray(header.ordersContents))) return headers.map(normalizeHeader);
    const [contents, items] = await Promise.all([getOrdersContent(), getOrdersContentItem()]);
    return joinOrders(headers, rows(contents, '전체 주문 물품'), rows(items, '전체 주문 옵션'));
  }

  function confirmOrder(ordersNumber, ordersConfrim) {
    return call('orderConfirm', { body: { orderId: ordersNumber, confirmType: ordersConfrim } });
  }

  async function createOrder(ordersContents) {
    const { ordersCost, contents } = prepareOrderRegistration(ordersContents);
    let ordersNumber;
    let ordersContentNumber;
    let ordersContentItemNumber;
    let stage = 'Orders';
    try {
      // 1. Orders를 먼저 INSERT하고 서버가 발급한 번호를 받습니다.
      ordersNumber = numberFrom(await call('orderCreate', {
        body: { eventNumber: EVENT_NUMBER, eventName: EVENT_NAME, ordersCost },
      }), 'ordersNumber');

      for (const { items, ...content } of contents) {
        // 2. 반환받은 Orders 번호를 FK로 사용하여 상품을 등록합니다.
        stage = 'Orders_Content';
        ordersContentNumber = undefined;
        ordersContentItemNumber = undefined;
        ordersContentNumber = numberFrom(await call('orderCreateContent', {
          body: { ordersNumber, ...content },
        }), 'ordersContentNumber');

        for (const item of items) {
          // 3. 해당 상품의 번호와 주문 번호를 함께 사용합니다.
          stage = 'Orders_Content_Item';
          ordersContentItemNumber = undefined;
          ordersContentItemNumber = numberFrom(await call('orderCreateContentItem', {
            body: {
              ordersNumber, ordersContentNumber,
              productNumber: content.productNumber, productName: content.productName,
              ...item,
            },
          }), 'ordersContentItemNumber');
          // 마지막 단계도 발급 번호가 있어야 성공으로 처리합니다.
        }
      }

      // 모든 INSERT가 성공한 이후에만 손님 확인 상태로 전환합니다.
      stage = '결제 확인 요청';
      await confirmOrder(ordersNumber, ORDERS_CONFRIM.REQUESTED);
      stage = '주문 조회';
      const order = await orderDetails(ordersNumber);
      if (![ORDERS_CONFRIM.REQUESTED, ORDERS_CONFRIM.CONFIRMED].includes(readOrdersConfrim(order))) {
        throw new Error('서버의 결제 확인 상태가 아직 반영되지 않았습니다.');
      }
      return order;
    } catch (error) {
      // 서버에서 이미 INSERT했을 수 있으므로 자동 재시도/삭제하지 않습니다.
      if (ordersNumber !== undefined) error.ordersNumber = ordersNumber;
      if (ordersContentNumber !== undefined) error.ordersContentNumber = ordersContentNumber;
      if (ordersContentItemNumber !== undefined) error.ordersContentItemNumber = ordersContentItemNumber;
      error.message = `[${stage}] ${error.message} · ${ordersNumber !== undefined ? `거래번호 ${ordersNumber}의 서버 상태를 확인하세요.` : '주문 생성 여부를 서버에서 확인하세요.'}`;
      throw error;
    }
  }

  async function getPosStatus() {
    const data = await call('posStatus');
    const mode = typeof data === 'number' ? data : data?.mode;
    if (mode === 0) return { mode: 0, order: null };
    if (mode !== 1) throw new Error('POS 상태 응답의 mode(0/1)를 확인하세요.');
    const ordersNumber = data?.order?.ordersNumber ?? data?.ordersNumber;
    // 상태 API가 1만 전달할 때는 전체 주문에서 확정 대기/결제 중 거래를 선택합니다.
    const order = ordersNumber != null
      ? Array.isArray(data?.order?.ordersContents) ? normalizeHeader(data.order) : await orderDetails(ordersNumber)
      : (await orders()).filter(row => row.ordersRemittance === false && [1, 2].includes(row.ordersConfrim)).sort((a, b) => String(a.ordersNumber).localeCompare(String(b.ordersNumber), 'en', { numeric: true }))[0];
    if (!order || order.ordersRemittance === true || order.ordersConfrim === 0) return { mode: 0, order: null };
    // 새 명세에는 계좌 전용 API가 없으므로 주문/POS 응답의 계좌 정보만 사용합니다.
    return { mode: 1, order: { ...data?.order, ...order } };
  }

  return {
    login: ({ staffId, staffPassword }) => call('login', { body: { staffId, staffPassword } }),
    session: () => call('session'),
    logout: () => call('logout'),
    password: body => call('password', { body }),
    products: query => call('product', { query }),
    productDetails: productNumber => call('productDetail', { query: { productNumber } }),
    updateProductItem: (productItemNumber, values) => call('productUpdate', { body: { ...values, productItemNumber } }),
    applyStock: productNumber => call('productApply', { body: { productNumber } }),
    participants: query => call('staff', { query }),
    staff: query => call('staff', { query }),
    participantSns: staffId => call('staffSNS', { query: { staffId } }),
    updateStaffStatus: (staffId, staffStatus) => call('staffUpdate', { body: { staffId, staffStatus } }),
    orders, orderDetails, getOrdersHeader, getOrdersContent, getOrdersContentItem,
    getOrderHeader, getOrderContent, getOrderContentItem,
    order: createOrder,
    deleteOrder: ordersNumber => call('orderDelete', { query: { orderId: ordersNumber } }),
    returnOrder: async ordersNumber => { await confirmOrder(ordersNumber, 0); return orderDetails(ordersNumber); },
    complete: ordersNumber => call('orderRemittance', { query: { orderId: ordersNumber } }),
    confirmOrder, getPosStatus,
    getRoster: query => call('posMember', { query }),
  };
}
