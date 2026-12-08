import React, { useEffect, useRef, useState } from 'react';
import { api, replaceWholeOrder, fetchCatalog, USE_MOCK } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice, Money } from '../components/common';
import { ORDERS_CONFRIM, readOrdersConfrim, getOrderQuantities, getEditableProducts } from '../domain/orderConfirmation.js';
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
  const orderState = order?.ordersConfrim;
  const ordersNumber = order?.ordersNumber;
  useEffect(() => { if (order) setQuantities(getOrderQuantities(order)); }, [ordersNumber, orderState]);
  // 결제 상태 조회 중에는 직원의 변경 요청과 경쟁하지 않습니다.
  useEffect(() => {
    if (!ordersNumber || busy) return;
    let active = true;
    let polling = false;
    async function sync() {
      if (polling || busyRef.current) return;
      polling = true;
      try {
        const latest = await api.orderDetails(ordersNumber);
        if (!active || busyRef.current) return;
        readOrdersConfrim(latest);
        if (latest.ordersRemittance === true || latest.ordersRemittance === 1) {
          setCompleted(true); setOrder(null); setQuantities({});
        } else if (latest.ordersStatus === 'CANCELLED') {
          setOrder(null); setQuantities({});
        } else { setOrder(latest); }
        setError('');
        if (latest.ordersConfrim === 0 || latest.ordersRemittance) {
          const rows = await fetchCatalog();
          if (active && !busyRef.current) setProducts(rows);
        }
      } catch (error) { if (active) setError(error.message); } finally { polling = false; }
    }
    const timer = setInterval(sync, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [ordersNumber, busy, setOrder, setCompleted, setProducts, setError]);
  const editing = orderState === ORDERS_CONFRIM.EDITING;
  const waiting = orderState === ORDERS_CONFRIM.REQUESTED;
  // 예약 수량은 자기 주문을 수정할 때만 가용 수량에 더합니다.
  const editable = order ? getEditableProducts(products ?? [], order) : (products ?? []);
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
    if (order && !window.confirm('미결제 거래 전체를 삭제하시겠습니까?')) return;
    return run(async () => {
      if (order) await api.deleteOrder(order.ordersNumber);
      setOrder(null); setQuantities({}); setProducts(await fetchCatalog());
    });
  }
  function submit() {
    if (!selected.length || waiting || creationUncertain) return;
    if (selected.some(item => quantities[item.productItemNumber] > getProductItemLimit(item))) { setError('재고 또는 최대 구매 수량을 확인하세요.'); return; }
    const contents = buildOrdersContents(selected, quantities, { includeDetails: !USE_MOCK });
    // 기존 주문을 삭제하기 전에 새 등록에 필요한 필드부터 검사합니다.
    if (!USE_MOCK) {
      try { prepareOrderRegistration(contents); }
      catch (error) { setError(error.message); return; }
    }
    return run(async () => {
      try {
        if (editing) {
          // 새 주문 생성 실패 시 이미 삭제된 번호를 다시 사용하지 않습니다.
          const next = await replaceWholeOrder(order.ordersNumber, contents, {
            deleteOrder: async number => { await api.deleteOrder(number); setOrder(null);
              try { setProducts(await fetchCatalog()); } catch { /* 삭제 성공은 유지 */ } }, order: api.order,
          });
          readOrdersConfrim(next); setOrder(next);
        } else { const next = await api.order(contents); readOrdersConfrim(next); setOrder(next); }
      } catch (error) {
        if (!USE_MOCK) setCreationUncertain(true);
        throw error;
      }
      try { setProducts(await fetchCatalog()); } catch { /* 거래 응답은 유지합니다. */ }
    });
  }
  function returnToEdit() { return run(async () => { const next = await api.returnOrder(ordersNumber); readOrdersConfrim(next); setOrder(next); }); }
  function changeMethod() { return run(async () => setOrder(await api.payment(ordersNumber, order.ordersPurchaseType === 'CASH' ? 'TRANSFER' : 'CASH'))); }
  function complete() {
    if (!window.confirm('실제 입금 또는 현금 수령을 확인하셨습니까?')) return;
    return run(async () => { await api.complete(ordersNumber); setCompleted(true); setOrder(null); setQuantities({}); });
  }
  if (completed) return <section className="transaction-message"><h1>결제 완료</h1><p>계산관리로 돌아가려면 위측의 버튼을 눌러주세요.</p><button className="text-button" onClick={() => { setCompleted(false); void fetchCatalog().then(setProducts).catch(error => setError(error.message)); }}>새 계산 시작</button></section>;
  if (orderState === ORDERS_CONFRIM.CONFIRMED) return <section className="transaction-message"><h1>결제 진행 중</h1><p>{order.ordersPurchaseType === 'CASH' ? '현금 수령' : '계좌 입금'} 확인 후 ‘결제 완료’ 버튼을 눌러주세요</p><Notice error={error}/><div className="transaction-actions"><button className="warning-button" disabled={busy} onClick={returnToEdit}>돌아가기</button><button disabled={busy} onClick={complete}>결제 완료</button></div>{USE_MOCK && <button className="text-button" disabled={busy} onClick={changeMethod}>{order.ordersPurchaseType === 'CASH' ? '계좌이체로 변경' : '현금 결제로 변경'}</button>}</section>;
  return <><Notice error={error}/>{creationUncertain && <p role="alert">중복 주문 방지를 위해 결제 요청을 잠갔습니다. 계산현황과 서버 내역을 확인하세요.</p>}{!products && !error && <p>불러오는 중…</p>}{editing && <p role="status" className="danger-text">수정 요청 · 기존 거래번호 {ordersNumber}</p>}<OrderPicker groups={groups} products={editable} selectedNumber={selectedNumber} setSelectedNumber={setSelectedNumber} quantities={quantities} selected={selected} changeQuantity={changeQuantity} total={total} order={order} waiting={waiting} busy={busy || creationUncertain} clear={clear} submit={submit} /></>;
}
