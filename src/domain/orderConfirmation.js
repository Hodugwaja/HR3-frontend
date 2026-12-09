// Orders_Confrim의 실제 DB 철자를 유지합니다. 결제 여부와는 별개입니다.
export const ORDERS_CONFRIM = Object.freeze({
  REQUESTED: 0, // INSERT 직후, 손님 확인 대기
  CONFIRMED: 1, // 손님 확인 완료
});

export function readOrdersConfrim(order) {
  const value = order?.ordersConfrim;
  if (!Object.values(ORDERS_CONFRIM).includes(value)) {
    throw new Error('주문의 ordersConfrim(0, 1)을 확인해주세요.');
  }
  return value;
}

// 수정 요청을 받은 주문의 기존 수량을 편집 화면에 복원합니다.
export function getOrderQuantities(order) {
  const quantities = {};
  for (const content of order?.ordersContents ?? []) {
    for (const item of content.ordersContentItems ?? []) {
      quantities[item.productItemNumber] = item.productCount;
    }
  }
  return quantities;
}

// 기존 주문에 예약된 재고도 해당 주문을 편집할 때는 다시 선택할 수 있습니다.
// 실제 서버도 같은 예약/복구 규칙을 적용해야 합니다.
export function getEditableProducts(products, order) {
  const reserved = getOrderQuantities(order);
  return products.map(product => ({
    ...product,
    productItemLeft: product.productItemLeft + (reserved[product.productItemNumber] ?? 0),
  }));
}

// MySQL BOOLEAN/TINYINT may arrive as 0/1. Normalize only known values.
export function normalizeOrder(order) {
  if (!order || typeof order !== 'object') return order;
  const value = order.ordersRemittance;
  if (value === 0 || value === 1) return { ...order, ordersRemittance: value === 1 };
  return order;
}

// 헤더가 먼저 INSERT되는 동안 POS에서 불완전한 주문을 확정하지 않도록 검사합니다.
// 서버 트랜잭션을 대체하는 것은 아닙니다.
export function hasCompleteOrderDetails(order) {
  const contents = order?.ordersContents;
  if (!Array.isArray(contents) || !contents.length) return false;
  let total = 0;
  for (const content of contents) {
    const items = content.ordersContentItems;
    if (!Array.isArray(items) || !items.length) return false;
    let count = 0;
    let cost = 0;
    for (const item of items) {
      const quantity = Number(item.productCount);
      const price = Number(item.productCost);
      if (!Number.isSafeInteger(quantity) || quantity <= 0 || item.productCost == null ||
          !Number.isSafeInteger(price) || price < 0) return false;
      count += quantity;
      cost += quantity * price;
    }
    if (count !== Number(content.productCount) || cost !== Number(content.productCost)) return false;
    total += cost;
  }
  return order.ordersCost != null && total === Number(order.ordersCost);
}
