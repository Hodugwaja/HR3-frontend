import { handlePosRequest } from './posMock.js';

// 개발 전용 가상 서버입니다. 실제 운영 환경에서는 사용하지 마세요.
const STORAGE_KEY = 'booth-demo-v1';
const SESSION_KEY = 'booth-session';
const INITIAL_DATA = {
  products: [
    { id: 1, name: '아크릴 키링', price: 8000, stock: 30 },
    { id: 2, name: '일러스트 엽서', price: 3000, stock: 50 },
    { id: 3, name: '스티커 세트', price: 5000, stock: 20 },
  ],
  participants: [
    { id: 1, name: '참가자 A', status: '대기' },
    { id: 2, name: '참가자 B', status: '완료' },
  ],
  staff: [
    { id: 1, name: '스태프 A', task: '상품 포장' },
    { id: 2, name: '스태프 B', task: '주문 확인' },
    { id: 3, name: '스태프 C', task: '' },
  ],
  orders: [],
  passwords: { user: '1234', '999': '1234' },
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

function login(database, { id, password }) {
  if (!Object.hasOwn(database.passwords, id) || database.passwords[id] !== password) {
    throw new Error('아이디 또는 비밀번호가 올바르지 않습니다.');
  }
  const account = { id, role: id === '999' ? 'POS' : 'USER' };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(account));
  return account;
}

function changePassword(database, account, { current, next }) {
  if (database.passwords[account.id] !== current) throw new Error('현재 비밀번호를 확인하세요.');
  if (typeof next !== 'string' || next.length < 4) throw new Error('4자 이상 입력하세요.');
  database.passwords[account.id] = next;
  return null;
}

function updateStock(database, id, { stock }) {
  const product = database.products.find(product => product.id === Number(id));
  if (!product || !Number.isInteger(stock) || stock < 0) throw new Error('재고를 확인하세요.');
  product.stock = stock;
  return product;
}

function updateParticipant(database, id, { status }) {
  const participant = database.participants.find(participant => participant.id === Number(id));
  if (!participant) throw new Error('참가자가 없습니다.');
  if (!['대기', '진행 중', '완료'].includes(status)) throw new Error('상태를 확인하세요.');
  participant.status = status;
  return participant;
}

function createOrder(database, account, { items }) {
  if (!Array.isArray(items) || !items.length) throw new Error('상품을 선택하세요.');
  let total = 0;
  // 검증 실패 시 데이터베이스를 저장하지 않으므로 재고 변경도 반영되지 않습니다.
  for (const item of items) {
    const product = database.products.find(product => product.id === item.id);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || product.stock < item.quantity) {
      throw new Error('재고가 부족합니다.');
    }
    product.stock -= item.quantity;
    total += product.price * item.quantity;
  }
  const order = {
    id: crypto.randomUUID(), ownerId: account.id,
    items: items.map(item => {
      const product = database.products.find(product => product.id === item.id);
      return { ...item, name: product.name, price: product.price };
    }),
    total, stage: 'REVIEW',
    method: 'TRANSFER', status: 'PENDING', bank: '예시 은행',
    account: '000-0000-0000 (예시)', qrUrl: '/images/demo-payment-qr.png', isDemo: true,
  };
  database.orders.push(order);
  return order;
}

function updateOrder(database, account, id, action, body) {
  const order = database.orders.find(order => order.id === id && order.ownerId === account.id);
  if (!order || order.status !== 'PENDING') throw new Error('처리할 수 없는 주문입니다.');
  switch (action) {
    case 'payment':
      if (!['TRANSFER', 'CASH'].includes(body.method)) throw new Error('결제 방식 오류');
      order.method = body.method;
      break;
    case 'complete':
      order.status = 'COMPLETED';
      break;
    case 'cancel':
      order.status = 'CANCELLED';
      for (const item of order.items) {
        const product = database.products.find(product => product.id === item.id);
        product.stock += item.quantity;
      }
      break;
    default:
      throw new Error('잘못된 요청입니다.');
  }
  return order;
}

export async function mockRequest(path, method = 'GET', body) {
  const database = loadDatabase();
  const account = getSession();
  const route = `${method} ${path}`;

  // 공개 API: 필요한 필드만 반환하며 로그인 여부를 검사하지 않습니다.
  switch (route) {
    case 'GET /products':
      return database.products.map(({ id, name, price, stock }) => ({ id, name, price, stock }));
    case 'GET /participants':
      return database.participants.map(({ id, name, status }) => ({ id, name, status }));
    case 'GET /auth/session':
      return account;
    case 'POST /auth/login':
      return login(database, body);
    case 'POST /auth/logout':
      sessionStorage.removeItem(SESSION_KEY);
      return null;
  }

  // 공개 조회 이외에는 인증 및 역할을 검사합니다.
  if (!account || !['USER', 'POS'].includes(account.role)) throw new Error('로그인이 필요합니다.');
  if (path.startsWith('/pos/')) {
    const result = handlePosRequest(database, account, path, method, body);
    if (method !== 'GET') saveDatabase(database);
    return result;
  }
  if (route === 'GET /staff') return database.staff;
  const [, resource, id, action] = path.split('/');
  if (account.role === 'POS' && ['orders', 'participants'].includes(resource)) throw new Error('권한이 없습니다.');

  if (resource === 'orders' && id && !action && method === 'GET') {
    const order = database.orders.find(item => item.id === id && item.ownerId === account.id);
    if (!order) throw new Error('주문을 찾을 수 없습니다.');
    return order;
  }

  let result;
  if (route === 'PATCH /auth/password') {
    result = changePassword(database, account, body);
  } else if (resource === 'products' && id && !action && method === 'PATCH') {
    result = updateStock(database, id, body);
  } else if (resource === 'participants' && id && !action && method === 'PATCH') {
    result = updateParticipant(database, id, body);
  } else if (route === 'POST /orders') {
    result = createOrder(database, account, body);
  } else if (resource === 'orders' && id && ((action === 'payment' && method === 'PATCH') || (['complete', 'cancel'].includes(action) && method === 'POST'))) {
    result = updateOrder(database, account, id, action, body);
  } else {
    throw new Error('지원하지 않는 요청입니다.');
  }
  saveDatabase(database);
  return result;
}
