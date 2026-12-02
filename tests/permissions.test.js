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
  await assert.rejects(mockRequest('/products/1', 'PATCH', { productItemLeft: 5 }));
  await assert.rejects(mockRequest('/participants/916', 'PATCH', { eventNumber: 1, eventStaffStatus: '부재' }));
  await assert.rejects(mockRequest('/staff'));
  await assert.rejects(mockRequest('/orders', 'POST', { ordersConfrim: 1, ordersContents: [] }));
  await mockRequest('/auth/login', 'POST', { staffId: '999', staffPassword: '1234' });
  await mockRequest('/products/1', 'PATCH', { productItemLeft: 5 });
  await assert.rejects(mockRequest('/participants/916', 'PATCH', { eventNumber: 1, eventStaffStatus: '부재' }));
  await assert.rejects(mockRequest('/orders', 'POST', { ordersConfrim: 1, ordersContents: [] }));
  await mockRequest('/auth/logout', 'POST');
  await mockRequest('/auth/login', 'POST', { staffId: 'user', staffPassword: '1234' });
  await mockRequest('/participants/916', 'PATCH', { eventNumber: 1, eventStaffStatus: '부재' });
  const order = await mockRequest('/orders', 'POST', { ordersConfrim: 1, ordersContents: [{ productNumber: 1, ordersContentItems: [{ productItemNumber: 1, productCount: 2 }] }] });
  assert.equal(order.ordersCost, 16000);
  await assert.rejects(mockRequest(`/orders/${order.ordersNumber}/complete`, 'POST'));
  await mockRequest('/auth/login', 'POST', { staffId: '999', staffPassword: '1234' });
  await mockRequest(`/pos/orders/${order.ordersNumber}/confirm`, 'POST', { ordersConfrim: 2 });
  await mockRequest('/auth/login', 'POST', { staffId: 'user', staffPassword: '1234' });
  assert.equal((await mockRequest(`/orders/${order.ordersNumber}/payment`, 'PATCH', { ordersPurchaseType: 'CASH' })).ordersPurchaseType, 'CASH');
  assert.equal((await mockRequest(`/orders/${order.ordersNumber}/complete`, 'POST')).ordersStatus, 'COMPLETED');
  await mockRequest('/auth/logout', 'POST');
  assert.equal((await mockRequest('/products'))[0].productItemLeft, 3);
  assert.equal((await mockRequest('/participants'))[0].eventStaffStatus, '부재');
});
