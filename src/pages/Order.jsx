import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice, Money } from '../components/common';
import Payment from './Payment';

function ProductCard({ product, quantity, disabled, onChange }) {
  return (
    <article className="panel">
      <span className="tag">재고 {product.stock}개</span>
      <h2>{product.name}</h2>
      <strong><Money value={product.price} /></strong>
      <div className="quantity">
        <button className="secondary" aria-label={`${product.name} 수량 감소`} disabled={disabled || quantity === 0} onClick={() => onChange(quantity - 1)}>−</button>
        <span>{quantity}</span>
        <button className="secondary" aria-label={`${product.name} 수량 증가`} disabled={disabled || quantity >= product.stock} onClick={() => onChange(quantity + 1)}>+</button>
      </div>
    </article>
  );
}

export default function Order({ order, setOrder }) {
  const { data: products, setData: setProducts, error, setError } = useLoad(api.products);
  const [quantities, setQuantities] = useState({});
  const [isBusy, setIsBusy] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  // 999에서 결제 수단을 바꾸거나 완료하면 일반 주문 화면에도 반영합니다.
  const orderId = order?.id;
  useEffect(() => {
    if (!orderId || isBusy) return;
    let active = true;
    let isPolling = false;
    async function syncOrder() {
      if (isPolling) return;
      isPolling = true;
      try {
        const latest = await api.orderDetails(orderId);
        if (!active) return;
        if (latest.status === 'COMPLETED' || latest.status === 'CANCELLED') {
          setOrder(null);
          setQuantities({});
          setIsComplete(latest.status === 'COMPLETED');
          // 주문 종료로 effect가 해제되기 전에 새 재고를 반영합니다.
          void api.products().then(setProducts).catch(() => {});
        } else {
          setOrder(current => current?.id === orderId ? latest : current);
        }
      } catch (error) {
        // 기존 V2 서버에서 조회 API가 없더라도 기존 결제 버튼은 유지합니다.
        if (active) setError(error.message);
      } finally {
        isPolling = false;
      }
    }
    const timer = window.setInterval(syncOrder, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [orderId, isBusy, setOrder, setProducts, setError]);

  const selectedProducts = (products ?? []).filter(product => quantities[product.id] > 0);
  const total = selectedProducts.reduce((sum, product) => sum + product.price * quantities[product.id], 0);

  function changeQuantity(productId, quantity) {
    setQuantities(previous => ({ ...previous, [productId]: quantity }));
  }

  // 주문 생성, 결제 변경, 완료, 취소의 공통 요청 처리입니다.
  async function runRequest(action) {
    if (isBusy) return;
    setIsBusy(true);
    setError('');
    try {
      await action();
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function createOrder() {
    const items = selectedProducts.map(product => ({ id: product.id, quantity: quantities[product.id] }));
    return runRequest(async () => {
      setOrder(await api.order(items));
    });
  }

  function changePaymentMethod() {
    const nextMethod = order.method === 'CASH' ? 'TRANSFER' : 'CASH';
    return runRequest(async () => {
      setOrder(await api.payment(order.id, nextMethod));
    });
  }

  async function resetOrder() {
    setOrder(null);
    setQuantities({});
    setProducts(await api.products());
  }

  function completeOrder() {
    return runRequest(async () => {
      await api.complete(order.id);
      setIsComplete(true);
      await resetOrder();
    });
  }

  function cancelOrder() {
    if (!window.confirm('주문을 취소하시겠습니까?')) return;
    return runRequest(async () => {
      await api.cancel(order.id);
      await resetOrder();
    });
  }

  if (isComplete) {
    return (
      <section className="panel narrow center">
        <span className="success-mark">✓</span>
        <h1>주문 완료</h1>
        <p>결제 완료 처리되었습니다.</p>
        <Notice error={error} />
        <button onClick={() => setIsComplete(false)}>새 주문</button>
      </section>
    );
  }

  if (order) {
    return <Payment order={order} isBusy={isBusy} error={error} onChangeMethod={changePaymentMethod} onComplete={completeOrder} onCancel={cancelOrder} />;
  }

  return (
    <>
      <h1>주문하기</h1>
      <p className="muted">상품과 수량을 선택하세요.</p>
      <Notice error={error} />
      <div className="order-layout">
        <section className="cards">
          {!products && !error && <p>불러오는 중…</p>}
          {products?.map(product => (
            <ProductCard key={product.id} product={product} quantity={quantities[product.id] ?? 0} disabled={isBusy} onChange={quantity => changeQuantity(product.id, quantity)} />
          ))}
        </section>
        <aside className="panel summary">
          <h2>주문 내역</h2>
          {selectedProducts.map(product => <p key={product.id}>{product.name} × {quantities[product.id]}</p>)}
          <div className="amount"><Money value={total} /></div>
          <button disabled={selectedProducts.length === 0 || isBusy} onClick={createOrder}>주문 완료 · 결제하기</button>
        </aside>
      </div>
    </>
  );
}
