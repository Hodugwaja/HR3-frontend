import { normalizeOrder, readOrdersConfrim } from '../domain/orderConfirmation.js';

// 표에는 개별 필드와 응답 JSON이 없으므로 DB camelCase 계약을 사용합니다.
// 실제 서버의 응답 구조가 다를 경우 이 파일에서만 변환합니다.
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
  const value = typeof data === 'number' ? data : data?.[field] ?? data?.insertId;
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`${field} 또는 insertId 응답이 필요합니다. 중복 생성 방지를 위해 서버 내역을 확인하세요.`);
  }
  return value;
}

// 주문 헤더, 물품, 옵션을 화면용 계층 구조로 결합합니다.
export function joinOrders(headers, contents, items) {
  return headers.map(header => normalizeOrder({
    ...header,
    ordersContents: contents.filter(content => content.ordersNumber === header.ordersNumber).map(content => ({
      ...content,
      ordersContentItems: items.filter(item => item.ordersNumber === header.ordersNumber && item.ordersContentNumber === content.ordersContentNumber),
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
    if (header.ordersNumber !== ordersNumber) throw new Error('요청한 거래번호와 응답 거래번호가 다릅니다.');
    if (Array.isArray(header.ordersContents)) return normalizeOrder(header);
    const [contents, items] = await Promise.all([getOrderContent(ordersNumber), getOrderContentItem(ordersNumber)]);
    return joinOrders([header], rows(contents, '주문 물품'), rows(items, '주문 옵션'))[0];
  }

  async function orders() {
    const headers = rows(await getOrdersHeader(), '전체 주문');
    if (headers.every(header => Array.isArray(header.ordersContents))) return headers.map(normalizeOrder);
    const [contents, items] = await Promise.all([getOrdersContent(), getOrdersContentItem()]);
    return joinOrders(headers, rows(contents, '전체 주문 물품'), rows(items, '전체 주문 옵션'));
  }

  function confirmOrder(ordersNumber, ordersConfrim) {
    return call('orderConfirm', { body: { ordersNumber, ordersConfrim } });
  }

  async function createOrder(ordersContents) {
    if (!ordersContents.length || ordersContents.some(content => !content.ordersContentItems?.length)) {
      throw new Error('주문 상품을 선택하세요.');
    }
    // 작성 중인 주문은 POS에 노출되지 않도록 0으로 생성합니다.
    // 성공한 생성 요청을 자동 재시도하지 않습니다.
    let ordersNumber;
    try {
      ordersNumber = numberFrom(await call('orderCreate', { body: { ordersConfrim: 0 } }), 'ordersNumber');
      for (const content of ordersContents) {
        const ordersContentNumber = numberFrom(await call('orderCreateContent', {
          body: { ordersNumber, productNumber: content.productNumber },
        }), 'ordersContentNumber');
        for (const item of content.ordersContentItems) {
          await call('orderCreateContentItem', {
            body: { ordersNumber, ordersContentNumber, productNumber: content.productNumber, productItemNumber: item.productItemNumber, productCount: item.productCount },
          });
        }
      }
      await confirmOrder(ordersNumber, 1);
      const order = await orderDetails(ordersNumber);
      readOrdersConfrim(order);
      return order;
    } catch (error) {
      // 통신 실패 시 서버에서 처리되었을 가능성이 있어 자동 삭제/재생성하지 않습니다.
      if (ordersNumber) error.ordersNumber = ordersNumber;
      error.message = `${error.message} · ${ordersNumber ? `거래번호 ${ordersNumber}의 서버 상태를 확인하세요.` : '주문 생성 여부를 서버에서 확인하세요.'}`;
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
      ? Array.isArray(data?.order?.ordersContents) ? normalizeOrder(data.order) : await orderDetails(ordersNumber)
      : (await orders()).filter(row => row.ordersRemittance === false && [1, 2].includes(row.ordersConfrim)).sort((a, b) => a.ordersNumber - b.ordersNumber)[0];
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
    deleteOrder: ordersNumber => call('orderDelete', { query: { ordersNumber } }),
    returnOrder: async ordersNumber => { await confirmOrder(ordersNumber, 0); return orderDetails(ordersNumber); },
    complete: ordersNumber => call('orderRemittance', { body: { ordersNumber, ordersRemittance: 1 } }),
    confirmOrder, getPosStatus,
    getRoster: query => call('posMember', { query }),
  };
}
