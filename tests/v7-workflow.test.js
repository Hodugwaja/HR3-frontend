import test from 'node:test';
import assert from 'node:assert/strict';
import { api, saveProductStock, replaceWholeOrder } from '../src/api/client.js';
import { posApi } from '../src/api/pos.js';
import { groupProducts, stockPercent, validateStock } from '../src/domain/catalog.js';
import { pickNews } from '../src/domain/news.js';
import { brandLogoUrl, safeLink, limitText } from '../src/domain/participantProfile.js';
import { validateStatus } from '../src/pos/config.js';
function storage() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value), removeItem: key => values.delete(key) }; }
function reset() { globalThis.localStorage = storage(); globalThis.sessionStorage = storage(); }
const login = staffId => api.login({ staffId, staffPassword: '1234' });
const contents = productCount => [{ productNumber: 1, ordersContentItems: [{ productItemNumber: 1, productCount }] }];
test('V7 거래 전체 삭제/재생성, 손님 확정, 직원 돌아가기 및 완료', async () => {
  reset(); await login('user');
  const first = await api.order(contents(2));
  await login('999'); await posApi.requestCorrection(first.ordersNumber);
  await login('user'); const second = await replaceWholeOrder(first.ordersNumber, contents(3));
  assert.notEqual(first.ordersNumber, second.ordersNumber);
  await assert.rejects(api.orderDetails(first.ordersNumber));
  assert.equal((await api.products())[0].productItemLeft, 27);
  await login('999'); await posApi.confirmOrder(second.ordersNumber);
  await login('user'); await api.returnOrder(second.ordersNumber);
  await login('999'); assert.equal((await posApi.getStatus()).mode, 0);
  assert.equal((await posApi.getOrderResult(second.ordersNumber)).ordersRemittance, false);
  await login('user'); const third = await replaceWholeOrder(second.ordersNumber, contents(1));
  await login('999'); await posApi.confirmOrder(third.ordersNumber);
  await login('user'); await api.complete(third.ordersNumber);
  await login('999'); assert.equal((await posApi.getStatus()).mode, 0);
  assert.equal((await posApi.getOrderResult(third.ordersNumber)).ordersRemittance, true);
  assert.equal((await api.products())[0].productItemLeft, 29);
});
test('미결제 수정 주문 삭제, 재고 복원, 결제 완료 주문 삭제 불가', async () => {
  reset(); await login('user'); const first = await api.order(contents(2));
  await assert.rejects(api.deleteOrder(first.ordersNumber));
  await login('999'); await posApi.requestCorrection(first.ordersNumber);
  await login('user'); await api.deleteOrder(first.ordersNumber);
  assert.equal((await api.products())[0].productItemLeft, 30);
  assert.deepEqual(await api.orders(), []);
});
test('재고 옵션 검증, 여러 옵션 저장 후 헤더 반영', async () => {
  reset(); await login('user');
  const groups = groupProducts(await api.products());
  assert.equal(groups[0].items.length, 4);
  assert.equal(stockPercent({ productItemCount: 80, productItemLeft: 40 }), 50);
  const fields = { productItemCost: 9000, productItemCount: 50, productItemLeft: 20, productItemMaxCount: 2 };
  assert.deepEqual(validateStock([fields]), [fields]);
  assert.throws(() => validateStock([{ ...fields, productItemLeft: 51 }]));
  assert.deepEqual(await saveProductStock(1, [{ productItemNumber: 1, ...fields }]), { productNumber: 1 });
  assert.equal((await api.products())[0].productItemCost, 9000);
});
test('공개 SNS, staffStatus 최대 15글자 및 사용자 권한', async () => {
  reset(); assert.ok((await api.participantSns('916')).length);
  await assert.rejects(api.updateStaffStatus('916','부스 대기'));
  await login('user'); await api.updateStaffStatus('916','잠시 외출');
  assert.equal((await api.participants())[0].staffStatus, '잠시 외출');
  await assert.rejects(api.updateStaffStatus('916','가'.repeat(16)));
  assert.equal(limitText('가'.repeat(20)).length,15);
  assert.equal(safeLink('javascript:alert(1)'),null);
  assert.match(brandLogoUrl('https://x.com','test'), /^https:\/\/cdn\.brandfetch\.io\/x\.com\//);
});
test('뉴스 확률, MySQL boolean 0 변환 및 포스기 상태 유효성', async () => {
  const entries = [{text:'일반',weight:99},{text:'이스터에그',weight:1}];
  assert.equal(pickNews(entries,()=>0.1),'일반'); assert.equal(pickNews(entries,()=>0.999),'이스터에그');
  reset(); await login('user'); const order = await api.order(contents(1));
  assert.equal(validateStatus({mode:1,order:{...order,ordersRemittance:0}}).order.ordersRemittance,false);
});

test('제품 헤더/상세 분리 API 및 flat API 모두 지원', async () => {
  const { fetchCatalog } = await import('../src/api/client.js');
  const item = { productNumber: 1, productItemNumber: 9 };
  assert.deepEqual(await fetchCatalog({ products: async () => [item] }), [item]);
  assert.deepEqual(await fetchCatalog({ products: async () => [{ productNumber: 1, productName: '회지' }], productDetails: async () => [{ productItemNumber: 9 }] }), [{ ...item, productName: '회지' }]);
});
