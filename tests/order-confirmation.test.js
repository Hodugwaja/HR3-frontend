import test from 'node:test';
import assert from 'node:assert/strict';
import { api, createApi, replaceOrderContents } from '../src/api/client.js';
import { posApi, createPosApi } from '../src/api/pos.js';
import { resolveEndpoint, findLegacyEndpoint } from '../src/api/backendContract.js';
import { getOrderQuantities, getEditableProducts, readOrdersConfrim } from '../src/domain/orderConfirmation.js';
import { validateStatus } from '../src/pos/config.js';

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

function login(staffId) {
  return api.login({ staffId, staffPassword: '1234' });
}

function contents(productCount) {
  return [{ productNumber: 1, ordersContentItems: [{ productItemNumber: 1, productCount }] }];
}

function resetStorage() {
  globalThis.localStorage = storage();
  globalThis.sessionStorage = storage();
}

test('거래 요청 → 손님 수정 → 두 API로 상세 교체 → 손님 확정 → 결제', async () => {
  resetStorage();
  await login('user');
  const original = await api.order(contents(2));
  const { ordersNumber } = original;
  assert.equal(readOrdersConfrim(original), 1);
  await assert.rejects(api.deleteOrderContents(ordersNumber));
  await assert.rejects(api.complete(ordersNumber));
  await login('999');
  assert.equal((await posApi.getStatus()).order.ordersConfrim, 1);
  await assert.rejects(posApi.changePayment(ordersNumber, 'CASH'));
  assert.deepEqual(await posApi.requestCorrection(ordersNumber), { mode: 0, order: null });
  await login('user');
  const editing = await api.orderDetails(ordersNumber);
  assert.equal(readOrdersConfrim(editing), 0);
  assert.deepEqual(getOrderQuantities(editing), { 1: 2 });
  assert.equal(getEditableProducts(await api.products(), editing)[0].productItemLeft, 30);
  const updated = await replaceOrderContents(ordersNumber, contents(3));
  assert.equal(updated.ordersNumber, ordersNumber);
  assert.equal(updated.ordersConfrim, 1);
  assert.notEqual(updated.ordersContents[0].ordersContentNumber, original.ordersContents[0].ordersContentNumber);
  assert.notEqual(updated.ordersContents[0].ordersContentItems[0].ordersContentItemNumber, original.ordersContents[0].ordersContentItems[0].ordersContentItemNumber);
  assert.equal(updated.ordersCost, 24000);
  assert.equal((await api.products())[0].productItemLeft, 27);
  await login('999');
  const status = validateStatus(await posApi.confirmOrder(ordersNumber));
  assert.equal(status.order.ordersConfrim, 2);
  assert.equal(status.order.ordersRemittance, false);
  await assert.rejects(posApi.requestCorrection(ordersNumber));
  await login('user');
  assert.equal((await api.orderDetails(ordersNumber)).ordersConfrim, 2);
  await assert.rejects(api.deleteOrderContents(ordersNumber));
  await login('999');
  await posApi.changePayment(ordersNumber, 'CASH');
  assert.deepEqual(await posApi.completeOrder(ordersNumber), { mode: 0, order: null });
  await login('user');
  assert.equal((await api.orderDetails(ordersNumber)).ordersRemittance, true);
});

test('상세 삭제 후 삽입 실패 시 0 상태 유지, 반복 삭제 및 재시도 재고 검증', async () => {
  resetStorage();
  await login('user');
  const original = await api.order(contents(2));
  const { ordersNumber } = original;
  await login('999');
  await posApi.requestCorrection(ordersNumber);
  await login('user');
  await api.deleteOrderContents(ordersNumber);
  await api.deleteOrderContents(ordersNumber);
  assert.equal((await api.products())[0].productItemLeft, 30);
  await assert.rejects(api.insertOrderContents(ordersNumber, contents(31)));
  const empty = await api.orderDetails(ordersNumber);
  assert.equal(empty.ordersConfrim, 0);
  assert.equal(empty.ordersContents.length, 0);
  assert.equal(empty.ordersCost, 0);
  await login('999');
  assert.deepEqual(await posApi.getStatus(), { mode: 0, order: null });
  await login('user');
  const retried = await replaceOrderContents(ordersNumber, contents(1));
  assert.equal(retried.ordersConfrim, 1);
  assert.equal((await api.products())[0].productItemLeft, 29);
});

test('두 상세 API 경로, 거래 상태 필드, 새 로스터 영문명 및 숫자 검증', async () => {
  const send = (...args) => args;
  const testApi = createApi(send);
  const testPos = createPosApi(send);
  assert.deepEqual(testApi.deleteOrderContents(4), ['/orders/4/contents', 'DELETE']);
  assert.deepEqual(testApi.insertOrderContents(4, contents(1)), ['/orders/4/contents', 'POST', { ordersContents: contents(1), ordersConfrim: 1 }]);
  assert.deepEqual(testPos.confirmOrder(4), ['/pos/orders/4/confirm', 'POST', { ordersConfrim: 2 }]);
  assert.deepEqual(testPos.requestCorrection(4), ['/pos/orders/4/confirm', 'POST', { ordersConfrim: 0 }]);
  assert.equal(findLegacyEndpoint('/orders/4/contents', 'DELETE').key, 'deleteOrderContents');
  assert.equal(resolveEndpoint('deleteOrderContents', { profile: 'legacy', params: { ordersNumber: 4 } }).path, '/orders/4/contents');
  assert.throws(() => resolveEndpoint('deleteOrderContents', { profile: 'hr3', params: { ordersNumber: 4 } }));
  assert.throws(() => readOrdersConfrim({ ordersConfrim: 3 }));
  resetStorage();
  await login('999');
  const [member] = await posApi.getRoster();
  assert.equal(member.staffLastName, 'Sung');
  assert.equal(member.staffFirstName, 'NAME');
  assert.equal(member.presentation, undefined);
});
