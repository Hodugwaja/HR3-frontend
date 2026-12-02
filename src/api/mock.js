import { handlePosRequest } from './posMock.js';
import { EVENT_STAFF_STATUSES } from '../domain/eventStaff.js';
import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';
import { getProductItemLimit } from '../domain/orders.js';

// 개발 전용 Mock. 새 거래 상태가 없는 이전 저장소와 분리합니다.
const STORAGE_KEY = 'booth-demo-v70';
const SESSION_KEY = 'booth-session-v70';
const EVENT_NUMBER = 1;
const INITIAL_DATA = {
  productItems: [
    { productNumber: 1, productItemNumber: 1, productName: '아크릴 키링', productItemName: '기본', productItemCost: 8000, productItemCount: 30, productItemLeft: 30 },
    { productNumber: 2, productItemNumber: 2, productName: '일러스트 엽서', productItemName: '기본', productItemCost: 3000, productItemCount: 50, productItemLeft: 50 },
    { productNumber: 3, productItemNumber: 3, productName: '스티커 세트', productItemName: '기본', productItemCost: 5000, productItemCount: 20, productItemLeft: 20 },
    { productNumber: 1, productItemNumber: 4, productName: '아크릴 키링', productItemName: '다른 디자인', productItemCost: 8000, productItemCount: 10, productItemLeft: 10 },
    { productNumber: 1, productItemNumber: 5, productName: '아크릴 키링', productItemName: '옵션3', productItemCost: 8000, productItemCount: 80, productItemLeft: 40, productItemMaxCount: 2 },
    { productNumber: 1, productItemNumber: 6, productName: '아크릴 키링', productItemName: '옵션4', productItemCost: 18000, productItemCount: 10, productItemLeft: 0, productItemMaxCount: 1 },
    { productNumber: 4, productItemNumber: 7, productName: '회지', productItemName: '옵션1', productItemCost: 20000, productItemCount: 100, productItemLeft: 50 },
  ].map(item => ({ eventNumber: EVENT_NUMBER, productItemMaxCount: null, productMaxCount: null, ...item })),
  eventStaff: [
    { staffId: '916', staffName: '참가자 A', eventNumber: EVENT_NUMBER, eventStaffStatus: '부스', staffTask: '상품 포장', staffBaseNumber: 916, staffDescription: 'Maximum effort!', staffMain: '예시 작품', staffStatus: '부스 대기', staffPersonalColor: '626ADD', staffSecondaryColor: 'B7D6C5' },
    { staffId: '917', staffName: '참가자 B', eventNumber: EVENT_NUMBER, eventStaffStatus: '열외', staffTask: '주문 확인', staffBaseNumber: 917, staffDescription: '오늘도 창작 중', staffMain: '예시 회지', staffStatus: '자리 비움', staffPersonalColor: 'FFB4CE', staffSecondaryColor: 'B9D5BF' },
    { staffId: '918', staffName: '참가자 C', eventNumber: EVENT_NUMBER, staffBaseNumber: 918, staffDescription: '즐거운 창작 생활', staffMain: '예시 일러스트', staffStatus: '휴식 중', staffPersonalColor: 'DFC999', staffSecondaryColor: 'C9D1E6' },
    { staffId: '919', staffName: '참가자 D', eventNumber: EVENT_NUMBER, staffBaseNumber: 919, staffDescription: '잘 부탁드립니다!', staffMain: '예시 만화', staffStatus: '부스 대기', staffPersonalColor: '6689DE', staffSecondaryColor: 'AAB4D9' },
    { staffId: '920', staffName: '참가자 E', eventNumber: EVENT_NUMBER, staffBaseNumber: 920, staffDescription: '반갑습니다', staffMain: '예시 굿즈', staffStatus: '금일 불참', staffPersonalColor: '87C8AF', staffSecondaryColor: 'D7E7E3' },
  ],
  staffSns: [{ staffId: '916', snsName: 'X', snsNumber: 1, snsFullname: 'https://x.com', snsLink: '@example (예시)', snsFullLink: 'https://x.com', snsShow: true }],
  accounts: [
    { staffId: 'user', staffPassword: '1234', staffAdminType: 'USER' },
    { staffId: '999', staffPassword: '1234', staffAdminType: 'POS' },
  ],
  orders: [],
  nextOrdersNumber: 1,
  nextOrdersContentNumber: 1,
  nextOrdersContentItemNumber: 1,
};

function loadDatabase() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') ?? structuredClone(INITIAL_DATA);
}
function saveDatabase(database) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
}
function getSession() {
  return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
}

function login(database, { staffId, staffPassword }) {
  const staff = database.accounts.find(row => row.staffId === staffId && row.staffPassword === staffPassword);
  if (!staff) throw new Error('아이디 또는 비밀번호가 올바르지 않습니다.');
  // 비밀번호는 로그인 응답 및 세션에 포함하지 않습니다.
  const account = { staffId: staff.staffId, staffAdminType: staff.staffAdminType };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(account));
  return account;
}

function changePassword(database, account, { currentStaffPassword, newStaffPassword }) {
  const staff = database.accounts.find(row => row.staffId === account.staffId);
  if (staff?.staffPassword !== currentStaffPassword) throw new Error('현재 비밀번호를 확인하세요.');
  if (typeof newStaffPassword !== 'string' || newStaffPassword.length < 4) throw new Error('4자 이상 입력하세요.');
  staff.staffPassword = newStaffPassword;
  return null;
}

function updateStock(database, productItemNumber, values) {
  const item = database.productItems.find(row => row.productItemNumber === Number(productItemNumber));
  if (!item) throw new Error('제품 옵션이 없습니다.');
  const keys = ['productItemCost', 'productItemCount', 'productItemLeft', 'productItemMaxCount'];
  const next = { ...item };
  for (const key of keys) {
    if (!(key in values)) continue;
    const value = values[key];
    if (!(key === 'productItemMaxCount' && value === null) && (!Number.isSafeInteger(value) || value < 0)) throw new Error('재고를 확인하세요.');
    next[key] = value;
  }
  if (next.productItemLeft > next.productItemCount) throw new Error('현재고량이 총재고량보다 클 수 없습니다.');
  Object.assign(item, next);
  return item;
}

function publicParticipant(row) {
  const { staffId, staffName, eventNumber, eventStaffStatus, staffBaseNumber, staffProfileImage, staffPersonalColor, staffSecondaryColor, staffDescription, staffMain, staffStatus } = row;
  return { staffId, staffName, eventNumber, eventStaffStatus, staffBaseNumber, staffProfileImage, staffPersonalColor, staffSecondaryColor, staffDescription, staffMain, staffStatus };
}

function updateParticipant(database, staffId, body) {
  const participant = database.eventStaff.find(row => row.staffId === staffId && (body.eventNumber === undefined || row.eventNumber === body.eventNumber));
  if (!participant) throw new Error('참가자가 없습니다.');
  if ('staffStatus' in body) {
    if (typeof body.staffStatus !== 'string' || !body.staffStatus.trim() || Array.from(body.staffStatus).length > 15) throw new Error('현재 위치를 15글자 이내로 입력하세요.');
    participant.staffStatus = body.staffStatus;
  } else {
    // 기존 테스트/이전 계약 호환용.
    if (!EVENT_STAFF_STATUSES.includes(body.eventStaffStatus)) throw new Error('상태를 확인하세요.');
    participant.eventStaffStatus = body.eventStaffStatus;
  }
  return publicParticipant(participant);
}

// 주문 상세의 옵션 가격은 단가, 상품 상세의 가격은 옵션 합계입니다.
// 실제 서버에서는 재고 차감 및 주문 저장을 DB 트랜잭션으로 처리해야 합니다.
function buildOrderContents(database, ordersNumber, ordersContents) {
  if (!Array.isArray(ordersContents) || !ordersContents.length) throw new Error('상품을 선택하세요.');
  const seenProducts = new Set();
  const seenItems = new Set();
  const contents = ordersContents.map(content => {
    if (seenProducts.has(content.productNumber) || !Array.isArray(content.ordersContentItems) || !content.ordersContentItems.length) {
      throw new Error('주문 상품 정보를 확인하세요.');
    }
    seenProducts.add(content.productNumber);
    const ordersContentNumber = database.nextOrdersContentNumber++;
    const items = content.ordersContentItems.map(({ productItemNumber, productCount }) => {
      const product = database.productItems.find(row => row.productItemNumber === productItemNumber && row.productNumber === content.productNumber);
      if (!product || seenItems.has(productItemNumber) || !Number.isInteger(productCount) || productCount < 1 || productCount > getProductItemLimit(product)) {
        throw new Error('재고 또는 구매 수량을 확인하세요.');
      }
      seenItems.add(productItemNumber);
      product.productItemLeft -= productCount;
      return {
        ordersContentItemNumber: database.nextOrdersContentItemNumber++,
        ordersContentNumber, ordersNumber,
        productNumber: product.productNumber, productName: product.productName,
        productItemNumber, productItemName: product.productItemName,
        productCost: product.productItemCost, productCount,
      };
    });
    const productCount = items.reduce((sum, item) => sum + item.productCount, 0);
    const product = database.productItems.find(row => row.productNumber === content.productNumber);
    if (product.productMaxCount > 0 && productCount > product.productMaxCount) throw new Error('상품 최대 구매 수량을 초과했습니다.');
    return {
      ordersContentNumber, ordersNumber,
      productNumber: content.productNumber, productName: items[0].productName,
      productCost: items.reduce((sum, item) => sum + item.productCost * item.productCount, 0),
      productCount, ordersContentItems: items,
    };
  });
  return contents;
}

function createOrder(database, account, { ordersContents, ordersConfrim }) {
  if (ordersConfrim !== ORDERS_CONFRIM.REQUESTED) throw new Error('거래 요청 상태를 확인하세요.');
  const ordersNumber = database.nextOrdersNumber++;
  const contents = buildOrderContents(database, ordersNumber, ordersContents);
  const order = {
    ordersNumber, eventNumber: EVENT_NUMBER, eventName: '예시 행사',
    ordersCost: contents.reduce((sum, content) => sum + content.productCost, 0),
    ordersConfrim, ordersRemittance: false, ordersDate: new Date().toISOString(), ordersPurchaseType: 'TRANSFER',
    ordersContents: contents,
    // 아래 필드는 현재 DB에 없는 운영용 확장값입니다.
    ownerStaffId: account.staffId, ordersStatus: 'PENDING',
    boothAccountBank: '예시 은행', boothAccountNumber: '000-0000-0000 (예시)', boothAccountDepositor: '예시 예금주',
    paymentQrUrl: '/images/main/account/demo-payment-qr.png', isDemo: true,
  };
  database.orders.push(order);
  return order;
}

// 상세 삭제와 삽입은 서로 별개의 요청입니다. 주문 헤더와 번호는 유지합니다.
function releaseReservedStock(database, order) {
  for (const content of order.ordersContents) {
    for (const item of content.ordersContentItems) {
      const product = database.productItems.find(row => row.productItemNumber === item.productItemNumber);
      product.productItemLeft += item.productCount;
    }
  }
}

function editOrderContents(database, account, ordersNumber, method, body) {
  const order = database.orders.find(row => row.ordersNumber === Number(ordersNumber) && row.ownerStaffId === account.staffId);
  if (!order || order.ordersStatus !== 'PENDING' || order.ordersRemittance || order.ordersConfrim !== ORDERS_CONFRIM.EDITING) {
    throw new Error('수정 요청을 받은 미결제 주문만 편집할 수 있습니다.');
  }

  if (method === 'DELETE') {
    // 반복 삭제는 빈 배열에 대해 동작하므로 재고가 중복 복구되지 않습니다.
    releaseReservedStock(database, order);
    order.ordersContents = [];
    order.ordersCost = 0;
    return order;
  }

  if (method === 'POST') {
    if (order.ordersContents.length || body?.ordersConfrim !== ORDERS_CONFRIM.REQUESTED) {
      throw new Error('기존 상세를 삭제하고 거래 요청 상태로 다시 등록하세요.');
    }
    const contents = buildOrderContents(database, order.ordersNumber, body.ordersContents);
    order.ordersContents = contents;
    order.ordersCost = contents.reduce((sum, content) => sum + content.productCost, 0);
    order.ordersConfrim = ORDERS_CONFRIM.REQUESTED;
    return order;
  }

  throw new Error('지원하지 않는 주문 수정 방식입니다.');
}

function updateOrder(database, account, ordersNumber, action, body) {
  const order = database.orders.find(row => row.ordersNumber === Number(ordersNumber) && row.ownerStaffId === account.staffId);
  if (!order || order.ordersStatus !== 'PENDING') throw new Error('처리할 수 없는 주문입니다.');
  if (['payment', 'complete'].includes(action) && order.ordersConfrim !== ORDERS_CONFRIM.CONFIRMED) {
    throw new Error('손님이 거래를 확정한 후 결제를 진행하세요.');
  }
  switch (action) {
    case 'payment':
      if (!['TRANSFER', 'CASH'].includes(body.ordersPurchaseType)) throw new Error('결제 방식 오류');
      order.ordersPurchaseType = body.ordersPurchaseType;
      break;
    case 'complete':
      order.ordersRemittance = true;
      order.ordersStatus = 'COMPLETED';
      break;
    case 'cancel':
      order.ordersStatus = 'CANCELLED';
      releaseReservedStock(database, order);
      break;
    default: throw new Error('잘못된 요청입니다.');
  }
  return order;
}

export async function mockRequest(path, method = 'GET', body) {
  const database = loadDatabase();
  const account = getSession();
  const route = `${method} ${path}`;
  switch (route) {
    case 'GET /products': return database.productItems;
    case 'GET /participants': return database.eventStaff.map(publicParticipant);
    case 'GET /auth/session': return account;
    case 'POST /auth/login': return login(database, body);
    case 'POST /auth/logout': sessionStorage.removeItem(SESSION_KEY); return null;
  }
  if (method === 'GET' && /^\/products\/\d+\/items$/.test(path)) return database.productItems.filter(row => row.productNumber === Number(path.split('/')[2]));
  if (method === 'GET' && /^\/participants\/[^/]+\/sns$/.test(path)) {
    const staffId = decodeURIComponent(path.split('/')[2]);
    return (database.staffSns ?? []).filter(row => row.staffId === staffId && row.snsShow);
  }
  if (!account || !['USER', 'POS'].includes(account.staffAdminType)) throw new Error('로그인이 필요합니다.');
  if (path.startsWith('/pos/')) {
    const result = handlePosRequest(database, account, path, method, body);
    if (method !== 'GET') saveDatabase(database);
    return result;
  }
  if (route === 'GET /staff') return database.eventStaff;
  const [, resource, encodedKey, action] = path.split('/');
  const key = encodedKey && decodeURIComponent(encodedKey);
  if (account.staffAdminType === 'POS' && ['orders', 'participants'].includes(resource)) throw new Error('권한이 없습니다.');
  if (resource === 'orders' && key && !action && method === 'GET') {
    const order = database.orders.find(row => row.ordersNumber === Number(key) && row.ownerStaffId === account.staffId);
    if (!order) throw new Error('주문을 찾을 수 없습니다.');
    return order;
  }
  if (route === 'GET /orders') return database.orders.filter(row => row.ownerStaffId === account.staffId);
  let result;
  if (route === 'PATCH /auth/password') result = changePassword(database, account, body);
  else if (route === 'POST /products/apply') {
    if (!database.productItems.some(row => row.productNumber === body.productNumber)) throw new Error('제품이 없습니다.');
    result = { productNumber: body.productNumber };
  }
  else if (resource === 'products' && key && !action && method === 'PATCH') result = updateStock(database, key, body);
  else if (resource === 'participants' && key && !action && method === 'PATCH') result = updateParticipant(database, key, body);
  else if (resource === 'orders' && key && !action && method === 'DELETE') {
    const index = database.orders.findIndex(row => row.ordersNumber === Number(key) && row.ownerStaffId === account.staffId && !row.ordersRemittance && row.ordersConfrim === 0);
    if (index < 0) throw new Error('수정 중인 미결제 주문만 삭제할 수 있습니다.');
    releaseReservedStock(database, database.orders[index]);
    database.orders.splice(index, 1);
    result = null;
  }
  else if (resource === 'orders' && key && action === 'return' && method === 'POST') {
    const order = database.orders.find(row => row.ordersNumber === Number(key) && row.ownerStaffId === account.staffId && !row.ordersRemittance && row.ordersStatus === 'PENDING' && row.ordersConfrim === 2);
    if (!order) throw new Error('확정된 미결제 주문만 되돌릴 수 있습니다.');
    order.ordersConfrim = 0; result = order;
  }
  else if (route === 'POST /orders') result = createOrder(database, account, body);
  else if (resource === 'orders' && key && action === 'contents' && ['DELETE', 'POST'].includes(method)) result = editOrderContents(database, account, key, method, body);
  else if (resource === 'orders' && key && ((action === 'payment' && method === 'PATCH') || (['complete', 'cancel'].includes(action) && method === 'POST'))) result = updateOrder(database, account, key, action, body);
  else throw new Error('지원하지 않는 요청입니다.');
  saveDatabase(database);
  return result;
}
