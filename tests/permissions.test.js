import test from 'node:test';
import assert from 'node:assert/strict';
import { canOpenPage, canEditInventory, canEditParticipants, getDefaultPage } from '../src/auth/permissions.js';
import { mockRequest } from '../src/api/mock.js';

function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
globalThis.localStorage = storage();
globalThis.sessionStorage = storage();

test('페이지 및 수정 권한', () => {
  for (const role of ['GUEST', 'USER', 'POS']) {
    assert.equal(canOpenPage(role, 'inventory'), true);
    assert.equal(canOpenPage(role, 'participants'), true);
    assert.equal(canOpenPage(role, 'order'), role === 'USER');
    assert.equal(canOpenPage(role, 'staff'), role === 'USER');
    assert.equal(canOpenPage(role, 'display'), role === 'POS');
    assert.equal(canEditInventory(role), role !== 'GUEST');
    assert.equal(canEditParticipants(role), role === 'USER');
  }
  assert.equal(getDefaultPage('POS'), 'display');
});

test('Mock 공개 조회 및 역할 제한, 주문/결제 흐름', async () => {
  assert.equal(await mockRequest('/auth/session'), null);
  assert.ok((await mockRequest('/products')).length);
  assert.ok((await mockRequest('/participants')).length);
  await assert.rejects(mockRequest('/products/1', 'PATCH', { stock: 5 }));
  await assert.rejects(mockRequest('/participants/1', 'PATCH', { status: '완료' }));
  await assert.rejects(mockRequest('/staff'));
  await assert.rejects(mockRequest('/orders', 'POST', { items: [] }));
  await mockRequest('/auth/login', 'POST', { id: '999', password: '1234' });
  await mockRequest('/products/1', 'PATCH', { stock: 5 });
  await assert.rejects(mockRequest('/participants/1', 'PATCH', { status: '완료' }));
  await assert.rejects(mockRequest('/orders', 'POST', { items: [] }));
  await mockRequest('/auth/logout', 'POST');
  await mockRequest('/auth/login', 'POST', { id: 'user', password: '1234' });
  await mockRequest('/participants/1', 'PATCH', { status: '완료' });
  const order = await mockRequest('/orders', 'POST', { items: [{ id: 1, quantity: 2 }] });
  assert.equal(order.total, 16000);
  assert.equal((await mockRequest(`/orders/${order.id}/payment`, 'PATCH', { method: 'CASH' })).method, 'CASH');
  assert.equal((await mockRequest(`/orders/${order.id}/complete`, 'POST')).status, 'COMPLETED');
  await mockRequest('/auth/logout', 'POST');
  assert.equal((await mockRequest('/products'))[0].stock, 3);
  assert.equal((await mockRequest('/participants'))[0].status, '완료');
});
