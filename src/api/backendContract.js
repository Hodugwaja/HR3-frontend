// 실제 서버 API 명세의 단일 수정 지점입니다.
// login URL은 사용자가 이전에 제공한 실제 요청 경로입니다.
// 나머지 path=null은 원본 명세 확인 전 미연결 상태입니다. method/path를 확인 후 등록하세요.
// legacyPath/legacyMethod는 V6.3 화면 및 Mock의 내부 계약이며 실제 서버 경로가 아닙니다.
function endpoint(legacyMethod, legacyPath, label, path = null, method = null) {
  return { legacyMethod, legacyPath, label, path, method };
}

export const BACKEND_ENDPOINTS = {
  login: endpoint('POST', '/auth/login', '로그인', '/auth/login', 'POST'),
  session: endpoint('GET', '/auth/session', '세션 확인'),
  logout: endpoint('POST', '/auth/logout', '로그아웃'),
  password: endpoint('PATCH', '/auth/password', '비밀번호 변경'),
  products: endpoint('GET', '/products', '재고현황 조회'),
  productDetails: endpoint('GET', '/products/:productNumber/items', '재고현황 상세 조회'),
  stock: endpoint('PATCH', '/products/:productItemNumber', '재고현황 변경'),
  applyStock: endpoint('POST', '/products/apply', '재고내역 반영'),
  participants: endpoint('GET', '/participants', '참가자 현황 조회'),
  participant: endpoint('PATCH', '/participants/:staffId', '참가자 현황 변경'),
  participantSns: endpoint('GET', '/participants/:staffId/sns', '참가자 SNS 조회'),
  staff: endpoint('GET', '/staff', '스태프 현황'),
  orders: endpoint('GET', '/orders', '계산현황 조회'),
  deleteOrder: endpoint('DELETE', '/orders/:ordersNumber', '미결제 주문 전체 삭제'),
  returnOrder: endpoint('POST', '/orders/:ordersNumber/return', '직원 결제 단계 되돌리기'),
  order: endpoint('POST', '/orders', '결제 처리'),
  deleteOrderContents: endpoint('DELETE', '/orders/:ordersNumber/contents', '주문 상세 및 옵션 전체 삭제'),
  orderContent: endpoint('POST', '/orders/:ordersNumber/contents', '결제 처리(물품)'),
  orderContentItem: endpoint('POST', '/orders/:ordersNumber/contents/:ordersContentNumber/items', '결제 처리(물품 상세)'),
  orderDetails: endpoint('GET', '/orders/:ordersNumber', '결제 내역 조회'),
  orderContents: endpoint('GET', '/orders/:ordersNumber/contents', '결제 내역 조회(물품)'),
  orderContentItems: endpoint('GET', '/orders/:ordersNumber/contents/:ordersContentNumber/items', '결제 내역 조회(물품 상세)'),
  payment: endpoint('PATCH', '/orders/:ordersNumber/payment', '결제 수단 변경'),
  complete: endpoint('POST', '/orders/:ordersNumber/complete', '결제 완료 처리'),
  cancel: endpoint('POST', '/orders/:ordersNumber/cancel', '결제 내역 삭제'),
  orderCheck: endpoint('GET', '/orders/check', '결제 내역 확인'),
  bankAccount: endpoint('GET', '/bank-account', '통장내역 조회'),
  posOrderResult: endpoint('GET', '/pos/orders/:ordersNumber/result', 'POS 직전 거래 결과 조회'),
  posStatus: endpoint('GET', '/pos/status', 'POS 상태'),
  roster: endpoint('GET', '/pos/roster', '로스터 명단'),
  posConfirm: endpoint('POST', '/pos/orders/:ordersNumber/confirm', 'POS 주문 확인'),
  posPayment: endpoint('PATCH', '/pos/orders/:ordersNumber/payment', 'POS 결제 수단 변경'),
  posComplete: endpoint('POST', '/pos/orders/:ordersNumber/complete', 'POS 결제 완료'),
};

export class UnconfiguredEndpointError extends Error {
  constructor(label) {
    super(`${label}: 실제 API 주소와 메서드가 아직 확인되지 않았습니다. backendContract.js를 설정하세요.`);
    this.name = 'UnconfiguredEndpointError';
  }
}

export function resolveEndpoint(key, { params = {}, body, profile = 'hr3' } = {}) {
  const route = BACKEND_ENDPOINTS[key];
  if (!route) throw new Error(`등록되지 않은 API: ${key}`);
  const useProposed = ['legacy', 'proposed'].includes(profile);
  const path = useProposed ? route.legacyPath : route.path;
  const method = useProposed ? route.legacyMethod : route.method;
  if (!path || !method) throw new UnconfiguredEndpointError(route.label);
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('API 경로는 /로 시작하는 상대 경로여야 합니다.');
  const resolvedPath = path.replace(/:([A-Za-z][A-Za-z0-9]*)/g, (_, name) => {
    if (params[name] === undefined || params[name] === null) throw new Error(`누락된 API 경로 변수: ${name}`);
    return encodeURIComponent(params[name]);
  });
  // 명세의 요청/응답 형식이 화면의 DB 기반 계약과 다를 때 이곳에서 변환합니다.
  const mapRequest = useProposed ? null : route.mapRequest;
  const mapResponse = useProposed ? null : route.mapResponse;
  const request = mapRequest ? mapRequest({ params, body }) : { body };
  const query = new URLSearchParams(request.query ?? {}).toString();
  return { path: query ? `${resolvedPath}?${query}` : resolvedPath, method, body: request.body, mapResponse };
}

// 기존 화면 API를 유지하면서 실제 서버 계약만 이 파일로 이동합니다.
export function findLegacyEndpoint(path, method) {
  // 고정 경로를 먼저 찾고, 그다음 동적 경로를 검사합니다.
  const entries = Object.entries(BACKEND_ENDPOINTS).sort(([, a], [, b]) =>
    Number(a.legacyPath.includes(':')) - Number(b.legacyPath.includes(':'))
  );
  for (const [key, route] of entries) {
    if (route.legacyMethod !== method) continue;
    const expected = route.legacyPath.split('/');
    const actual = path.split('/');
    if (expected.length !== actual.length) continue;
    const params = {};
    const matches = expected.every((part, index) => {
      if (!part.startsWith(':')) return part === actual[index];
      if (!actual[index]) return false;
      params[part.slice(1)] = decodeURIComponent(actual[index]);
      return true;
    });
    if (matches) return { key, params };
  }
  throw new Error(`등록되지 않은 화면 API: ${method} ${path}`);
}
