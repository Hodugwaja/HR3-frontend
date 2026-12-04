import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackendClient } from '../src/api/backendClient.js';
import { BACKEND_ENDPOINTS, resolveEndpoint } from '../src/api/backendContract.js';
import { clearTokenSession, readTokenSession } from '../src/api/tokenSession.js';
import { createHr3Api, joinOrders } from '../src/api/hr3Api.js';

const jsonResponse = (data, status = 200) => ({ status, ok: status >= 200 && status < 300, json: async () => data });

test('새 명세 25개 경로만 등록, GET body 금지, query 인코딩', () => {
  assert.equal(Object.keys(BACKEND_ENDPOINTS).length, 25);
  assert.equal(resolveEndpoint('productDetail', { query: { productNumber: 1 } }).path, '/product/readContent?productNumber=1');
  assert.equal(resolveEndpoint('staffSNS', { query: { staffId: 'a/b' } }).path, '/staff/read/sns?staffId=a%2Fb');
  assert.equal(resolveEndpoint('orderConfirm').path, '/order/confirm');
  assert.throws(() => resolveEndpoint('orders', { body: {} }), /GET/);
  assert.throws(() => resolveEndpoint('payment'), /등록되지 않은/);
});

test('로그인 JWT, 실제 세션과 로그아웃 호출', async () => {
  clearTokenSession();
  const calls = [];
  const account = { staffId: '999', staffAdminType: 'POS' };
  const backend = createBackendClient({ baseUrl: 'http://localhost:1212/api/af3/', authMode: 'bearer', fetcher: async (url, options) => {
    calls.push([url, options]);
    return jsonResponse(url.endsWith('/auth/login') ? { token: 'test-token', account } : url.endsWith('/auth/session') ? account : []);
  } });
  assert.equal(await backend.call('session'), null);
  assert.deepEqual(await backend.call('login', { body: { staffId: '999', staffPassword: '1234' } }), account);
  assert.deepEqual(await backend.call('session'), account);
  await backend.call('product');
  await backend.call('logout');
  assert.deepEqual(calls.map(([url]) => url.split('/api/af3')[1]), ['/auth/login', '/auth/session', '/product/read', '/auth/logout']);
  assert.equal(calls[0][1].headers.Authorization, undefined);
  assert.equal(calls[1][1].headers.Authorization, 'Bearer test-token');
  assert.equal(calls[0][1].credentials, 'omit');
  assert.equal(readTokenSession(), null);
});

test('실제 fetch 주소와 body/query 전달', async () => {
  const calls = [];
  const backend = createBackendClient({ baseUrl: '/api/af3', authMode: 'cookie', fetcher: async (url, options) => {
    calls.push([url, options]); return jsonResponse({ data: [] });
  } });
  const api = createHr3Api(backend.call);
  await api.productDetails(1);
  await api.updateProductItem(4, { productItemLeft: 10 });
  await api.confirmOrder(12, 2);
  await api.complete(12);
  await api.deleteOrder(12);
  assert.deepEqual(calls.map(([url, o]) => [url, o.method, o.body && JSON.parse(o.body)]), [
    ['/api/af3/product/readContent?productNumber=1', 'GET', undefined],
    ['/api/af3/product/update', 'PATCH', { productItemLeft: 10, productItemNumber: 4 }],
    ['/api/af3/order/confirm', 'PATCH', { ordersNumber: 12, ordersConfrim: 2 }],
    ['/api/af3/order/remittance', 'PATCH', { ordersNumber: 12, ordersRemittance: 1 }],
    ['/api/af3/order/delete?ordersNumber=12', 'DELETE', undefined],
  ]);
});

test('주문 생성 3단계, 모든 옵션 등록 이후 확정 요청', async () => {
  const calls = [];
  const header = { ordersNumber: 12, ordersConfrim: 1, ordersRemittance: 0, ordersCost: 16000 };
  const content = { ordersNumber: 12, ordersContentNumber: 35, productNumber: 1 };
  const item = { ...content, productItemNumber: 4, productCount: 2 };
  const api = createHr3Api(async (key, options) => {
    calls.push([key, options]);
    return { orderCreate: { ordersNumber: 12 }, orderCreateContent: { insertId: 35 }, order: header, orderContent: [content], orderContentItem: [item] }[key];
  });
  const result = await api.order([{ productNumber: 1, ordersContentItems: [{ productItemNumber: 4, productCount: 2 }] }]);
  assert.deepEqual(calls.map(([key]) => key), ['orderCreate', 'orderCreateContent', 'orderCreateContentItem', 'orderConfirm', 'order', 'orderContent', 'orderContentItem']);
  assert.deepEqual(calls[0][1].body, { ordersConfrim: 0 });
  assert.deepEqual(calls[2][1].body, item);
  assert.deepEqual(calls[3][1].body, { ordersNumber: 12, ordersConfrim: 1 });
  assert.equal(result.ordersContents[0].ordersContentItems[0].productCount, 2);
  assert.equal(result.ordersRemittance, false);
});

test('중간 생성 실패 후 확정 및 자동 재생성 금지', async () => {
  const calls = [];
  const api = createHr3Api(async key => {
    calls.push(key);
    if (key === 'orderCreate') return { ordersNumber: 12 };
    if (key === 'orderCreateContent') throw new Error('실패');
  });
  await assert.rejects(api.order([{ productNumber: 1, ordersContentItems: [{ productItemNumber: 4, productCount: 2 }] }]), /거래번호 12/);
  assert.deepEqual(calls, ['orderCreate', 'orderCreateContent']);
});

test('POS 숫자 상태와 단일 거래 조회, 완료 거래 제외', async () => {
  const header = { ordersNumber: 12, ordersConfrim: 2, ordersRemittance: 0, ordersContents: [], ordersPurchaseType: 'TRANSFER', ordersCost: 100 };
  let data = { mode: 1, ordersNumber: 12 };
  const api = createHr3Api(async key => ({ posStatus: data, order: header, orders: [header] }[key]));
  assert.equal((await api.getPosStatus()).order.ordersNumber, 12);
  data = 1; assert.equal((await api.getPosStatus()).order.ordersNumber, 12);
  header.ordersRemittance = 1; assert.equal((await api.getPosStatus()).mode, 0);
  data = 0; assert.equal((await api.getPosStatus()).mode, 0);
});

test('JWT 누락 및 401 오류 처리', async () => {
  clearTokenSession();
  const account = { staffId: '916', staffAdminType: 'USER' };
  let payload = account;
  let status = 200;
  const backend = createBackendClient({ baseUrl: '/api', authMode: 'bearer', fetcher: async () => jsonResponse(payload, status) });
  await assert.rejects(backend.call('login'), /JWT/);
  payload = { token: 'test-token', account };
  await backend.call('login');
  status = 401; payload = { message: '만료' };
  await assert.rejects(backend.call('product'), /만료/);
  assert.equal(readTokenSession(), null);
});
