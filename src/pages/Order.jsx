import React, { useEffect, useRef, useState } from 'react';
import { api, fetchCatalog, USE_MOCK } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice, Money } from '../components/common';
import { ORDERS_CONFRIM, readOrdersConfrim, getOrderQuantities } from '../domain/orderConfirmation.js';
import { buildOrdersContents, getProductItemLimit, getRemainingProductLimit, prepareOrderRegistration } from '../domain/orders.js';
import { groupProducts } from '../domain/catalog.js';

function OrderPicker({ groups, selectedNumber, setSelectedNumber, quantities, products, selected, changeQuantity, total, order, waiting, busy, clear, submit }) {
  const group = groups.find(row => row.productNumber === selectedNumber) ?? groups[0];
  const locked = waiting || busy;
  return <>
    <div className="page-heading"><h1>계산 내역 추가{order ? ` (${order.ordersNumber})` : ''}</h1>{!waiting && <button className="text-button danger-text" disabled={busy} onClick={clear}>내용 비우기</button>}</div>
    {waiting && <p className="order-state" role="status">손님 확인 대기 중 · 3초마다 확인합니다.</p>}
    <div className="hr-order-grid">
      <div className="order-products" aria-label="제품 선택">{groups.map(row => <button key={row.productNumber} className={group?.productNumber === row.productNumber ? 'active-product' : ''} onClick={() => setSelectedNumber(row.productNumber)}>{row.productName}</button>)}</div>
      <div className="order-options">{group?.items.map(item => {
        const quantity = quantities[item.productItemNumber] ?? 0;
        const unavailable = item.productItemLeft <= 0 || getProductItemLimit(item) <= 0 || getRemainingProductLimit(item, products, quantities) <= 0;
        return <div className="order-option" key={item.productItemNumber}><h2>{item.productName}({item.productItemName})</h2><span className={!quantity && unavailable ? 'danger-text' : ''}>{item.productItemLeft}개 남음 (최대 {item.productItemMaxCount > 0 ? `${item.productItemMaxCount}개` : '무제한'})</span>{quantity ? <b>선택됨</b> : unavailable ? <b className="danger-text">선택불가</b> : <button disabled={locked} onClick={() => changeQuantity(item, 1)}>선택</button>}</div>;
      })}</div>
      <aside className="order-cart"><div className="cart-scroll">{selected.map(item => {
        const quantity = quantities[item.productItemNumber];
        return <div className="cart-row" key={item.productItemNumber}><b>{item.productName}({item.productItemName})</b><button className="text-button" disabled={locked} aria-label={`${item.productItemName} 감소`} onClick={() => changeQuantity(item, quantity - 1)}>−</button><span>{quantity}</span><button className="text-button" disabled={locked || quantity >= getProductItemLimit(item) || getRemainingProductLimit(item, products, quantities) <= 0} aria-label={`${item.productItemName} 증가`} onClick={() => changeQuantity(item, quantity + 1)}>+</button></div>;
      })}</div><div className="cart-total"><strong>총 금액</strong><div className="amount"><Money value={total} /></div><button disabled={locked || !selected.length} onClick={submit}>{waiting ? '결제 요청 중…' : '결제 요청'}</button></div></aside>
    </div>
  </>;
}

export default function Order({ order, setOrder, completed, setCompleted }) {
  const { data: products, setData: setProducts, error, setError } = useLoad(fetchCatalog);
  const [quantities, setQuantities] = useState({});
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [creationUncertain, setCreationUncertain] = useState(false);
  const [completionUncertain, setCompletionUncertain] = useState(false);
  const completionUncertainRef = useRef(false);
  const orderState = order?.ordersConfrim;
  const ordersNumber = order?.ordersNumber;
  useEffect(() => { if (order) setQuantities(getOrderQuantities(order)); }, [ordersNumber, orderState]);
  // 결제 상태 조회 중에는 직원의 변경 요청과 경쟁하지 않습니다.
  useEffect(() => {
    if (!ordersNumber || busy || completionUncertain) return;
    let active = true;
    let polling = false;
    async function sync() {
      if (polling || busyRef.current || completionUncertainRef.current) return;
      polling = true;
      try {
        const latest = await api.orderDetails(ordersNumber);
        if (!active || busyRef.current || completionUncertainRef.current) return;
        readOrdersConfrim(latest);
        if (latest.ordersRemittance === true || latest.ordersRemittance === 1) {
          setCompleted(true); setOrder(null); setQuantities({});
        } else if (latest.ordersStatus === 'CANCELLED') {
          setOrder(null); setQuantities({});
        } else { setOrder(latest); }
        setError('');
        if (latest.ordersRemittance) {
          const rows = await fetchCatalog();
          if (active && !busyRef.current) setProducts(rows);
        }
      } catch (error) { if (active && !busyRef.current && !completionUncertainRef.current) setError(error.message); } finally { polling = false; }
    }
    const timer = setInterval(sync, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [ordersNumber, busy, completionUncertain, setOrder, setCompleted, setProducts, setError]);
  const waiting = orderState === ORDERS_CONFRIM.REQUESTED;
  const editable = products ?? [];
  const groups = groupProducts(editable);
  const selected = editable.filter(item => quantities[item.productItemNumber] > 0);
  const total = waiting ? order.ordersCost : selected.reduce((sum, item) => sum + item.productItemCost * quantities[item.productItemNumber], 0);
  function changeQuantity(item, count) {
    if (busyRef.current || waiting) return;
    setQuantities(previous => {
      const old = previous[item.productItemNumber] ?? 0;
      const limit = Math.min(getProductItemLimit(item), old + getRemainingProductLimit(item, editable, previous));
      return { ...previous, [item.productItemNumber]: Math.max(0, Math.min(limit, count)) };
    });
  }
  async function run(action) {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setError('');
    try { await action(); } catch (error) { setError(error.message); } finally { busyRef.current = false; setBusy(false); }
  }
  function clear() {
    if (order) return;
    return run(async () => {
      setOrder(null); setQuantities({}); setProducts(await fetchCatalog());
    });
  }
  function submit() {
    if (!selected.length || order || creationUncertain) return;
    if (selected.some(item => quantities[item.productItemNumber] > getProductItemLimit(item))) { setError('재고 또는 최대 구매 수량을 확인하세요.'); return; }
    const contents = buildOrdersContents(selected, quantities, { includeDetails: !USE_MOCK });
    // 첫 INSERT 이전에 새 등록에 필요한 필드를 검사합니다.
    if (!USE_MOCK) {
      try { prepareOrderRegistration(contents); }
      catch (error) { setError(error.message); return; }
    }
    return run(async () => {
      try {
        const next = await api.order(contents);
        readOrdersConfrim(next);
        setOrder(next);
      } catch (error) {
        if (!USE_MOCK) setCreationUncertain(true);
        throw error;
      }
      try { setProducts(await fetchCatalog()); } catch { /* 거래 응답은 유지합니다. */ }
    });
  }
  function cancelForEdit() {
    if (!waiting || !window.confirm('손님 확인 전 주문을 삭제하고 상품을 수정하시겠습니까?')) return;
    return run(async () => {
      const latest = await api.orderDetails(ordersNumber);
      if (readOrdersConfrim(latest) !== ORDERS_CONFRIM.REQUESTED || latest.ordersRemittance) {
        setOrder(latest);
        throw new Error('손님이 이미 확인한 주문은 수정할 수 없습니다.');
      }
      await api.deleteOrder(ordersNumber);
      setOrder(null);
      setQuantities(getOrderQuantities(latest));
      setProducts(await fetchCatalog());
    });
  }
  function changeMethod() { return run(async () => setOrder(await api.payment(ordersNumber, order.ordersPurchaseType === 'CASH' ? 'TRANSFER' : 'CASH'))); }
  function complete() {
    if (busyRef.current || completionUncertainRef.current || orderState !== ORDERS_CONFRIM.CONFIRMED) return;
    if (!window.confirm('실제 입금 또는 현금 수령을 확인하셨습니까?')) return;
    return run(async () => {
      try {
        // 실제 서버: remittance → inventory → apply 순서로 완료합니다.
        // Mock은 주문 생성 시 이미 재고를 예약하므로 기존 완료 처리를 유지합니다.
        await api.complete(ordersNumber);
      } catch (error) {
        // remittance만 성공했을 수도 있습니다. 폴링이 완료 화면으로 전환하거나
        // 결제 버튼이 재활성화되어 재고가 중복 차감되는 일을 방지합니다.
        completionUncertainRef.current = true;
        setCompletionUncertain(true);
        throw error;
      }
      // 쓰기 API가 모두 성공한 뒤에는 조회 실패가 발생해도 쓰기를 재실행하지 않습니다.
      try {
        setProducts(await fetchCatalog());
      } catch (error) {
        setProducts(null);
        setError(`결제 및 재고 반영 완료 · 최신 재고 조회 실패: ${error.message}`);
      }
      setCompleted(true); setOrder(null); setQuantities({});
    });
  }
  if (completionUncertain) return <section className="transaction-message"><h1>결제 및 재고 처리 확인 필요</h1><Notice error={error}/><p role="alert">일부 단계가 이미 처리되었을 수 있습니다. 중복 결제 및 재고 차감 방지를 위해 결제 완료 요청을 잠갔습니다. 거래번호 {ordersNumber}의 서버 상태를 확인하세요.</p></section>;
  if (completed) return <section className="transaction-message"><h1>결제 완료</h1><Notice error={error}/><p>계산관리로 돌아가려면 위측의 버튼을 눌러주세요.</p><button className="text-button" disabled={busy} onClick={() => run(async () => { setProducts(await fetchCatalog()); setCompleted(false); })}>새 계산 시작</button></section>;
  if (orderState === ORDERS_CONFRIM.CONFIRMED) return <section className="transaction-message"><h1>결제 진행 중</h1><p>{USE_MOCK && order.ordersPurchaseType === 'CASH' ? '현금 수령' : '계좌 입금'} 확인 후 ‘결제 완료’ 버튼을 눌러주세요</p><Notice error={error}/><div className="transaction-actions"><button disabled={busy} onClick={complete}>결제 완료</button></div>{USE_MOCK && <button className="text-button" disabled={busy} onClick={changeMethod}>{order.ordersPurchaseType === 'CASH' ? '계좌이체로 변경' : '현금 결제로 변경'}</button>}</section>;
  return <><Notice error={error}/>{creationUncertain && <p role="alert">중복 주문 방지를 위해 결제 요청을 잠갔습니다. 계산현황과 서버 내역을 확인하세요.</p>}{!products && !error && <p>불러오는 중…</p>}{waiting && <button className="warning-button" disabled={busy} onClick={cancelForEdit}>주문 취소 후 수정</button>}<OrderPicker groups={groups} products={editable} selectedNumber={selectedNumber} setSelectedNumber={setSelectedNumber} quantities={quantities} selected={selected} changeQuantity={changeQuantity} total={total} order={order} waiting={waiting} busy={busy || creationUncertain} clear={clear} submit={submit} /></>;
}
