// Orders_Confrim의 실제 DB 철자를 유지합니다. 결제 여부와는 별개입니다.
export const ORDERS_CONFRIM = Object.freeze({
  EDITING: 0,
  REQUESTED: 1,
  CONFIRMED: 2,
});

export function readOrdersConfrim(order) {
  const value = order?.ordersConfrim;
  if (!Object.values(ORDERS_CONFRIM).includes(value)) {
    throw new Error('주문의 ordersConfrim(0, 1, 2)을 확인해주세요.');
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
