// API의 Product + Product_Item 조인 결과를 Product 단위로 묶습니다.
export function groupProducts(items = []) {
  const groups = new Map();
  for (const item of items) {
    if (!groups.has(item.productNumber)) groups.set(item.productNumber, { productNumber: item.productNumber, productName: item.productName, items: [] });
    groups.get(item.productNumber).items.push(item);
  }
  return [...groups.values()];
}
export function stockPercent(item) {
  return item.productItemCount > 0 ? Math.min(100, Math.max(0, item.productItemLeft / item.productItemCount * 100)) : 0;
}
export const stockFields = [
  ['productItemCost', '가격'], ['productItemCount', '총 재고량'], ['productItemLeft', '현 재고량'], ['productItemMaxCount', '최대 구매량'],
];
export function validateStock(rows) {
  for (const row of rows) {
    for (const [key, label] of stockFields) {
      if (key === 'productItemMaxCount' && row[key] === '') continue;
      if (row[key] === '' || !Number.isSafeInteger(Number(row[key])) || Number(row[key]) < 0) throw new Error(`${row.productItemName}: ${label}을 확인하세요.`);
    }
    if (Number(row.productItemLeft) > Number(row.productItemCount)) throw new Error('현재고량이 총재고량보다 클 수 없습니다.');
  }
  return rows.map(row => Object.fromEntries(stockFields.map(([key]) => [key, row[key] === '' ? null : Number(row[key])])));
}
