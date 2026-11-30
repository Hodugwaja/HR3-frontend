import test from 'node:test';
import assert from 'node:assert/strict';
import { mockRequest } from '../src/api/mock.js';
import { portraitUrl, DEFAULT_PORTRAIT, validateStatus, nextPaymentMethod } from '../src/pos/config.js';

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

globalThis.localStorage = storage();
globalThis.sessionStorage = storage();

async function login(id) {
  await mockRequest('/auth/login', 'POST', { id, password: '1234' });
}

const getStatus = () => mockRequest('/pos/status');

test('999 전용 API 권한, 주문 대기열, 결제 단계 및 완료 후 복귀', async () => {
  await assert.rejects(getStatus());
  await login('999');
  assert.deepEqual(await getStatus(), { mode: 0, order: null });
  const roster = await mockRequest('/pos/roster');
  assert.equal(roster[0].number, 916);
  await login('user');
  await assert.rejects(getStatus());
  await assert.rejects(mockRequest('/pos/roster'));
  const first = await mockRequest('/orders', 'POST', { items: [{ id: 1, quantity: 2 }] });
  const second = await mockRequest('/orders', 'POST', { items: [{ id: 2, quantity: 1 }] });
  await login('999');
  const path = `/pos/orders/${first.id}`;
  let status = await getStatus();
  assert.equal(status.mode, 1);
  assert.equal(status.order.id, first.id);
  assert.equal(status.order.stage, 'REVIEW');
  assert.equal(status.order.items[0].name, '아크릴 키링');
  assert.equal(status.order.total, 16000);
  await assert.rejects(mockRequest(`${path}/complete`, 'POST'));
  await assert.rejects(mockRequest(`/pos/orders/${second.id}/confirm`, 'POST'));
  status = await mockRequest(`${path}/confirm`, 'POST');
  assert.equal(status.order.stage, 'PAYMENT');
  assert.equal(status.order.method, 'TRANSFER');
  status = await mockRequest(`${path}/payment`, 'PATCH', { method: 'CASH' });
  assert.equal(status.order.method, 'CASH');
  status = await mockRequest(`${path}/payment`, 'PATCH', { method: 'TRANSFER' });
  assert.equal(status.order.method, 'TRANSFER');
  status = await mockRequest(`${path}/payment`, 'PATCH', { method: 'CASH' });
  assert.equal(status.order.method, 'CASH');
  status = await mockRequest(`${path}/complete`, 'POST');
  assert.equal(status.order.id, second.id);
  // 완료 재요청에도 다음 주문 상태를 건드리지 않습니다.
  assert.equal((await mockRequest(`${path}/complete`, 'POST')).order.id, second.id);
  const secondPath = `/pos/orders/${second.id}`;
  await mockRequest(`${secondPath}/confirm`, 'POST');
  assert.deepEqual(await mockRequest(`${secondPath}/complete`, 'POST'), { mode: 0, order: null });
  await login('user');
  assert.equal((await mockRequest(`/orders/${first.id}`)).status, 'COMPLETED');
  assert.equal((await mockRequest('/products'))[0].stock, 28);
});

test('이미지 경로와 POS 응답 형식 검증', () => {
  assert.equal(portraitUrl(null), DEFAULT_PORTRAIT);
  assert.equal(portraitUrl('../bad.png'), DEFAULT_PORTRAIT);
  assert.equal(portraitUrl('https://example.com/a.png'), DEFAULT_PORTRAIT);
  assert.equal(portraitUrl('images/staff 916.png'), '/images/staff%20916.png');
  assert.equal(nextPaymentMethod('TRANSFER'), 'CASH');
  assert.equal(nextPaymentMethod('CASH'), 'TRANSFER');
  assert.throws(() => validateStatus({ mode: 1 }));
  assert.throws(() => validateStatus({ mode: 2 }));
  assert.deepEqual(validateStatus({ mode: 0 }), { mode: 0, order: null });
});
