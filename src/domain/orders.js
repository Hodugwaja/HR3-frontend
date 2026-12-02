// Product_Item의 남은 수량과 최대 구매 수량 중 작은 값을 사용합니다.
// 0/null 최대 구매 수량은 제한 없음으로 가정합니다.
export function getProductItemLimit(productItem) {
  const max = productItem.productItemMaxCount;
  return Math.min(productItem.productItemLeft, max > 0 ? max : Infinity);
}

// Orders_Content 아래에 Orders_Content_Item을 묶습니다.
// 가격, 주문번호, 결제 여부는 서버가 결정하므로 요청에 넣지 않습니다.
export function buildOrdersContents(selectedProducts, quantities) {
  const contents = new Map();
  for (const product of selectedProducts) {
    const { productNumber, productItemNumber } = product;
    if (!(quantities[productItemNumber] > 0)) continue;
    if (!contents.has(productNumber)) {
      contents.set(productNumber, { productNumber, ordersContentItems: [] });
    }
    contents.get(productNumber).ordersContentItems.push({
      productItemNumber,
      productCount: quantities[productItemNumber],
    });
  }
  return [...contents.values()];
}

// 상품 전체의 최대 구매 수량은 해당 상품의 모든 옵션에 합산 적용합니다.
export function getRemainingProductLimit(product, products, quantities) {
  if (!(product.productMaxCount > 0)) return Infinity;
  const selectedCount = products
    .filter(item => item.productNumber === product.productNumber)
    .reduce((sum, item) => sum + (quantities[item.productItemNumber] ?? 0), 0);
  return Math.max(0, product.productMaxCount - selectedCount);
}
