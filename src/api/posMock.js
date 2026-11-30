// 개발용 POS API. 주문은 일반 USER가 생성하고 999가 확인/결제합니다.
// 로스터는 전투기 대신 광선/유성 편대로 연출합니다.
const DEMO_ROSTER = [
  {
    id: 1,
    number: 916,
    surname: 'Sung',
    givenName: 'NAME',
    name: '성 이름',
    boothName: '부스명을 넣을 거예요',
    image: null,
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
    id: 2,
    number: 917,
    surname: 'Kim',
    givenName: 'HANA',
    name: '김하나',
    boothName: 'BOOTH DESK',
    image: null,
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
  const order = database.orders.find(item => item.status === 'PENDING');
  if (!order) return { mode: 0, order: null };
  return {
    mode: 1,
    order: {
      ...order,
      stage: order.stage || 'REVIEW',
      // 이전 V2 저장 데이터에도 상품 정보를 보완합니다.
      items: order.items.map(item => {
        const product = database.products.find(product => product.id === item.id);
        return { ...item, name: item.name ?? product?.name, price: item.price ?? product?.price ?? 0 };
      }),
    },
  };
}

export function handlePosRequest(database, account, path, method, body) {
  if (account?.role !== 'POS') throw new Error('999 전용 API입니다.');
  if (method === 'GET' && path === '/pos/status') return getOrderStatus(database);
  if (method === 'GET' && path === '/pos/roster') return database.roster ?? DEMO_ROSTER;

  const match = path.match(/^\/pos\/orders\/([^/]+)\/(confirm|payment|complete)$/);
  if (!match) throw new Error('지원하지 않는 POS 요청입니다.');
  const [, encodedId, action] = match;
  const id = decodeURIComponent(encodedId);
  const order = database.orders.find(item => item.id === id);
  if (!order) throw new Error('주문을 찾을 수 없습니다.');
  // 완료 재요청은 추가 결제나 재고 변경 없이 최신 상태를 반환합니다.
  if (action === 'complete' && method === 'POST' && order.status === 'COMPLETED') {
    return getOrderStatus(database);
  }
  const current = getOrderStatus(database).order;
  if (current?.id !== id || order.status !== 'PENDING') throw new Error('현재 처리 중인 주문이 아닙니다.');

  if (action === 'confirm' && method === 'POST') {
    order.stage = 'PAYMENT';
  } else if (action === 'payment' && method === 'PATCH' && order.stage === 'PAYMENT') {
    if (!['TRANSFER', 'CASH'].includes(body?.method)) throw new Error('결제 방식 오류');
    order.method = body.method;
  } else if (action === 'complete' && method === 'POST' && order.stage === 'PAYMENT') {
    order.status = 'COMPLETED';
  } else {
    throw new Error('결제 단계 또는 요청 방식을 확인하세요.');
  }
  return getOrderStatus(database);
}
