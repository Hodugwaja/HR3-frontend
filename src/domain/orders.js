// Product_Item의 남은 수량과 최대 구매 수량 중 작은 값을 사용합니다.
// 0/null 최대 구매 수량은 제한 없음으로 가정합니다.
export function getProductItemLimit(productItem) {
  const max = productItem.productItemMaxCount;
  return Math.min(productItem.productItemLeft, max > 0 ? max : Infinity);
}

// Orders_Content 아래에 Orders_Content_Item을 묶습니다.
// 실제 등록 API는 상품명과 가격 스냅샷도 요구합니다. Mock은 기존 최소 형식을 유지합니다.
export function buildOrdersContents(selectedProducts, quantities, { includeDetails = false } = {}) {
  const contents = new Map();
  for (const product of selectedProducts) {
    const { productNumber, productItemNumber } = product;
    if (!(quantities[productItemNumber] > 0)) continue;
    if (!contents.has(productNumber)) {
      contents.set(productNumber, {
        productNumber,
        ...(includeDetails ? { productName: product.productName } : {}),
        ordersContentItems: [],
      });
    }
    contents.get(productNumber).ordersContentItems.push({
      productItemNumber,
      productCount: quantities[productItemNumber],
      ...(includeDetails ? {
        productItemName: product.productItemName,
        productCost: product.productItemCost,
      } : {}),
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

// getTableNumber()의 결과는 숫자 또는 문자열일 수 있으므로 원본 번호를 보존합니다.
export function isRecordNumber(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0;
  return typeof value === 'string' && value.trim().length > 0 && !/^0+$/.test(value.trim());
}

function nonnegativeInteger(value, label) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      String(value).trim() === '' || !Number.isSafeInteger(Number(value)) || Number(value) < 0) {
    throw new Error(`${label} 값을 확인하세요.`);
  }
  return Number(value);
}

// 첫 POST 이전에 전체 요청을 검증하고 금액을 계산합니다.
// 상품 단위 productCost는 옵션별 단가 × 수량의 합계(기존 Mock 규칙)입니다.
export function prepareOrderRegistration(ordersContents) {
  if (!Array.isArray(ordersContents) || !ordersContents.length) {
    throw new Error('주문 상품을 선택하세요.');
  }
  const contents = ordersContents.map(content => {
    const { productNumber, productName, ordersContentItems } = content;
    if (!isRecordNumber(productNumber) || typeof productName !== 'string' || !productName.trim() ||
        !Array.isArray(ordersContentItems) || !ordersContentItems.length) {
      throw new Error('주문 상품의 번호, 이름 및 옵션을 확인하세요.');
    }
    const items = ordersContentItems.map(item => {
      const { productItemNumber, productItemName } = item;
      if (!isRecordNumber(productItemNumber) || typeof productItemName !== 'string' || !productItemName.trim()) {
        throw new Error(`${productName}: 옵션 번호와 이름을 확인하세요.`);
      }
      const productCost = nonnegativeInteger(item.productCost, `${productName}(${productItemName}) 단가`);
      const productCount = nonnegativeInteger(item.productCount, `${productName}(${productItemName}) 수량`);
      if (productCount === 0) throw new Error('주문 수량은 1개 이상이어야 합니다.');
      return { productItemNumber, productItemName, productCost, productCount };
    });
    const productCost = nonnegativeInteger(items.reduce((sum, item) => sum + item.productCost * item.productCount, 0), `${productName} 합계`);
    const productCount = nonnegativeInteger(items.reduce((sum, item) => sum + item.productCount, 0), `${productName} 총수량`);
    return { productNumber, productName, productCost, productCount, items };
  });
  const ordersCost = nonnegativeInteger(contents.reduce((sum, content) => sum + content.productCost, 0), '주문 총액');
  return { ordersCost, contents };
}
