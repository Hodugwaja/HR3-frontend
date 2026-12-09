// 개발용 POS API. 주문은 일반 USER가 생성하고 999가 확인/결제합니다.
// 로스터는 전투기 대신 광선/유성 편대로 연출합니다.
import { ORDERS_CONFRIM, hasCompleteOrderDetails } from '../domain/orderConfirmation.js';

const DEMO_ROSTER = [
  {
    staffId: '916',
    staffBaseNumber: 916,
    staffName: '성 이름',
    staffPersonalColor: '777C9E',
    staffSecondaryColor: '9CA3CE',
    staffLastName: 'Sung',
    staffFirstName: 'NAME',
    boothName: '부스명',
    staffProfileImage: null,
    flight: { direction: 'UP', durationMs: 3000 },
    colors: {
      background: '#000000',
      text: '#777C9E',
      surname: '#777C9E',
      givenName: '#9CA3CE',
      number: '#AAB6D9',
      numberFlash: '#FFFFFF',
      lineCores: ['#F4FBFF', '#E7FDFF', '#FFFFFF', '#E7FDFF', '#F4FBFF'],
      label: '#AAB6D9',
      lineCore: '#E9FCFF',
      lines: ['#249DD8', '#35BAEA', '#8DEEFF', '#35BAEA', '#249DD8'],
      line: '#28B8E3',
      footer: '#666989',
      footerText: '#08090E',
    },
  },
  {
    staffId: '917',
    staffBaseNumber: 917,
    staffName: '김하나',
    staffPersonalColor: 'B491C7',
    staffSecondaryColor: 'E1BCFF',
    staffLastName: 'Kim',
    staffFirstName: 'HANA',
    boothName: 'BOOTH DESK',
    staffProfileImage: null,
    flight: { direction: 'UP_LEFT', durationMs: 2600 },
    colors: {
      background: '#090610',
      text: '#B491C7',
      surname: '#B491C7',
      givenName: '#E1BCFF',
      number: '#F2CAFF',
      numberFlash: '#FFFFFF',
      trails: ['#D469FF', '#F08BFF', '#FFD5FF', '#F08BFF', '#D469FF'],
      lineCores: ['#FFF0FF', '#FFF6FF', '#FFFFFF', '#FFF6FF', '#FFF0FF'],
      label: '#F2CAFF',
      lineCore: '#FFF3FF',
      lineGlow: '#E780FF',
      line: '#E780FF',
      footer: '#875CA6',
      footerText: '#FFFFFF',
    },
  },
];

function getOrderStatus(database) {
  const order = database.orders.find(row => !row.ordersRemittance);
  if (!order) return { mode: 0, order: null };
  return hasCompleteOrderDetails(order) ? { mode: 1, order } : { mode: 1, order: null, pending: true };
}

export function handlePosRequest(database, account, path, method, body) {
  if (account?.staffAdminType !== 'POS') throw new Error('999 전용 API입니다.');
  if (method === 'GET' && path === '/pos/status') return getOrderStatus(database);
  if (method === 'GET' && path === '/pos/roster') return database.roster ?? DEMO_ROSTER;

  const resultMatch = path.match(/^\/pos\/orders\/(\d+)\/result$/);
  if (method === 'GET' && resultMatch) {
    const order = database.orders.find(row => row.ordersNumber === Number(resultMatch[1]));
    return order ? { ordersNumber: order.ordersNumber, ordersRemittance: order.ordersRemittance, ordersConfrim: order.ordersConfrim } : null;
  }
  const match = path.match(/^\/pos\/orders\/([^/]+)\/(confirm|payment|complete)$/);
  if (!match) throw new Error('지원하지 않는 POS 요청입니다.');
  const [, encodedNumber, action] = match;
  const ordersNumber = Number(decodeURIComponent(encodedNumber));
  const order = database.orders.find(row => row.ordersNumber === ordersNumber);
  if (!order) throw new Error('주문을 찾을 수 없습니다.');
  if (getOrderStatus(database).order?.ordersNumber !== ordersNumber || order.ordersStatus !== 'PENDING') {
    throw new Error('현재 처리 중인 주문이 아닙니다.');
  }
  if (action === 'confirm' && method === 'POST') {
    if (order.ordersConfrim !== ORDERS_CONFRIM.REQUESTED ||
        body?.ordersConfrim !== ORDERS_CONFRIM.CONFIRMED) {
      throw new Error('확인 대기 중인 주문만 확정할 수 있습니다.');
    }
    order.ordersConfrim = body.ordersConfrim;
  } else if (action === 'payment' && method === 'PATCH' && order.ordersConfrim === ORDERS_CONFRIM.CONFIRMED) {
    if (!['TRANSFER', 'CASH'].includes(body?.ordersPurchaseType)) throw new Error('결제 방식 오류');
    order.ordersPurchaseType = body.ordersPurchaseType;
  } else {
    throw new Error('결제 단계 또는 요청 방식을 확인하세요.');
  }
  return getOrderStatus(database);
}
