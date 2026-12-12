// 기존 API 표 + 재고 업데이트 및 POS 계좌 조회 API. 실제 네트워크 요청은 이 목록만 사용합니다.
// GET은 브라우저 fetch에서 body를 사용할 수 없습니다.
function endpoint(method, path, label) {
  return Object.freeze({ method, path, label });
}

export const BACKEND_ENDPOINTS = Object.freeze({
  login: endpoint('POST', '/auth/login', '로그인'),
  session: endpoint('GET', '/auth/session', '세션 확인'),
  password: endpoint('PATCH', '/auth/chpassword', '비밀번호 변경'),
  logout: endpoint('POST', '/auth/logout', '로그아웃'),
  product: endpoint('GET', '/product/read', '재고현황 조회'),
  productDetail: endpoint('GET', '/product/readContent', '재고현황 상세 조회'),
  productUpdate: endpoint('PATCH', '/product/update', '재고현황 변경'),
  productApply: endpoint('PATCH', '/product/apply', '재고내역 반영'),
  staff: endpoint('GET', '/staff/read', '참가자 현황 조회'),
  staffSNS: endpoint('GET', '/staff/read/sns', '참가자 SNS 조회'),
  staffUpdate: endpoint('PATCH', '/staff/update', '참가자 현황 변경'),
  orderCreate: endpoint('POST', '/order/create', '결제 처리'),
  orderCreateContent: endpoint('POST', '/order/create/content', '결제 처리(물품)'),
  orderCreateContentItem: endpoint('POST', '/order/create/content/item', '결제 처리(물품 상세)'),
  order: endpoint('GET', '/order/', '단일 결제 내역 조회'),
  orderContent: endpoint('GET', '/order/content', '단일 결제 물품 조회'),
  orderContentItem: endpoint('GET', '/order/content/item', '단일 결제 옵션 조회'),
  orders: endpoint('GET', '/orders/', '전체 결제 내역 조회'),
  ordersContent: endpoint('GET', '/orders/content', '전체 결제 물품 조회'),
  ordersContentItem: endpoint('GET', '/orders/content/item', '전체 결제 옵션 조회'),
  orderConfirm: endpoint('PATCH', '/order/confirm', '계산값 수정'),
  orderRemittance: endpoint('PATCH', '/order/remittance', '결제 완료 처리'),
  orderInventory: endpoint('PATCH', '/order/inventory', '판매 재고 업데이트'),
  orderDelete: endpoint('DELETE', '/order/delete', '결제 내역 삭제'),
  posStatus: endpoint('GET', '/pos/status', '포스기 상태'),
  posAccount: endpoint('GET', '/pos/account', 'POS 계좌 정보 조회'),
  posMember: endpoint('GET', '/pos/member', '로스터 명단 조회'),
});

export function resolveEndpoint(key, { query = {}, body } = {}) {
  const route = BACKEND_ENDPOINTS[key];
  if (!route) throw new Error(`등록되지 않은 API: ${key}`);
  if (route.method === 'GET' && body !== undefined) {
    throw new Error('GET 요청에는 body 대신 query를 사용하세요.');
  }
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) search.set(name, String(value));
  }
  const suffix = search.size ? `?${search}` : '';
  return { path: `${route.path}${suffix}`, method: route.method, body };
}
