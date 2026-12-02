import test from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../src/api/client.js';
import { createPosApi } from '../src/api/pos.js';
import { mockRequest } from '../src/api/mock.js';
import { getRole } from '../src/auth/permissions.js';
import { buildOrdersContents, getRemainingProductLimit } from '../src/domain/orders.js';
import { getMemberColors, getRosterThemeStyle } from '../src/pos/rosterTheme.js';
import { validateStatus } from '../src/pos/config.js';

function storage() {
  const data = new Map();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}
globalThis.localStorage = storage();
globalThis.sessionStorage = storage();

test('DB camelCase API 경로 및 요청 본문', async () => {
  const send = (...args) => args;
  const api = createApi(send);
  const posApi = createPosApi(send);
  assert.deepEqual(api.login({ staffId: '999', staffPassword: '1234', role: 'POS' }), ['/auth/login', 'POST', { staffId: '999', staffPassword: '1234' }]);
  assert.deepEqual(api.password({ currentStaffPassword: '1234', newStaffPassword: '5678' }), ['/auth/password', 'PATCH', { currentStaffPassword: '1234', newStaffPassword: '5678' }]);
  assert.deepEqual(api.stock(4, 10), ['/products/4', 'PATCH', { productItemLeft: 10 }]);
  assert.deepEqual(api.participant('staff/a', { eventNumber: 1, eventStaffStatus: '부스' }), ['/participants/staff%2Fa', 'PATCH', { eventNumber: 1, eventStaffStatus: '부스' }]);
  assert.deepEqual(api.payment(5, 'CASH'), ['/orders/5/payment', 'PATCH', { ordersPurchaseType: 'CASH' }]);
  assert.deepEqual(posApi.changePayment(5, 'CASH'), ['/pos/orders/5/payment', 'PATCH', { ordersPurchaseType: 'CASH' }]);
  assert.deepEqual(api.order([]), ['/orders', 'POST', { ordersContents: [], ordersConfrim: 1 }]);
});

test('로그인 및 세션 응답에 DB 권한명 사용, 비밀번호 제외', async () => {
  const account = await mockRequest('/auth/login', 'POST', { staffId: '999', staffPassword: '1234' });
  assert.deepEqual(account, { staffId: '999', staffAdminType: 'POS' });
  assert.equal(getRole(account), 'POS');
  assert.equal(getRole({ id: '999', role: 'POS' }), 'GUEST');
  assert.equal(getRole(null), 'GUEST');
  assert.deepEqual(await mockRequest('/auth/session'), account);
  await mockRequest('/auth/password', 'PATCH', { currentStaffPassword: '1234', newStaffPassword: '5678' });
  await mockRequest('/auth/logout', 'POST');
  await assert.rejects(mockRequest('/auth/login', 'POST', { staffId: '999', staffPassword: '1234' }));
  await mockRequest('/auth/login', 'POST', { staffId: '999', staffPassword: '5678' });
});

test('동일 상품 옵션 그룹화, 숫자 주문 PK, 취소 재고 복구 및 복합 PK 검증', async () => {
  await mockRequest('/auth/login', 'POST', { staffId: 'user', staffPassword: '1234' });
  const products = await mockRequest('/products');
  const selected = products.filter(item => item.productNumber === 1);
  const ordersContents = buildOrdersContents(selected, { 1: 2, 4: 1 });
  assert.deepEqual(ordersContents, [{ productNumber: 1, ordersContentItems: [{ productItemNumber: 1, productCount: 2 }, { productItemNumber: 4, productCount: 1 }] }]);
  assert.equal(getRemainingProductLimit({ productNumber: 1, productMaxCount: 4 }, selected, { 1: 2, 4: 1 }), 1);
  const order = await mockRequest('/orders', 'POST', { ordersConfrim: 1, ordersContents });
  assert.equal(Number.isInteger(order.ordersNumber), true);
  assert.equal(order.ordersCost, 24000);
  assert.equal(order.ordersRemittance, false);
  assert.equal(order.ordersContents[0].productCount, 3);
  assert.equal(order.ordersContents[0].ordersContentItems.length, 2);
  assert.equal(validateStatus({ mode: 1, order }).order.ordersNumber, order.ordersNumber);
  await mockRequest(`/orders/${order.ordersNumber}/cancel`, 'POST');
  assert.deepEqual(await mockRequest('/products'), products);
  await assert.rejects(mockRequest('/participants/916', 'PATCH', { eventNumber: 999, eventStaffStatus: '부재' }));
  await assert.rejects(mockRequest('/orders', 'POST', { ordersConfrim: 1, ordersContents: [{ productNumber: 2, ordersContentItems: [{ productItemNumber: 1, productCount: 1 }] }] }));
  assert.deepEqual(await mockRequest('/products'), products);
});

test('DB CHAR(6) 색상 우선 및 잘못된 값 fallback', () => {
  const style = getRosterThemeStyle(getMemberColors({ staffPersonalColor: 'AABBCC', staffSecondaryColor: '123456', colors: { number: '#FFFFFF', line: '#FFFFFF' } }));
  assert.equal(style['--roster-number'], '#AABBCC');
  assert.equal(style['--roster-surname'], '#AABBCC');
  assert.equal(style['--roster-given-name'], '#123456');
  assert.equal(style['--roster-line'], '#123456');
  assert.equal(getMemberColors({ staffPersonalColor: 'invalid', colors: { text: '#ABCDEF' } }).text, '#ABCDEF');
});
