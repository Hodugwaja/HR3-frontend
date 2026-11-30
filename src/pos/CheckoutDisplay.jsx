import React from 'react';
import { posApi } from '../api/pos';
import { PAYMENT_METHOD, POS_STAGE, nextPaymentMethod } from './config';

function formatMoney(value) {
  return `${Number(value).toLocaleString('ko-KR')}원`;
}

function OrderSummary({ order }) {
  return (
    <section className="pos-panel pos-order-summary">
      <p className="pos-kicker">ORDER SUMMARY</p>
      <h2>계산대 현황</h2>
      <p className="pos-order-id">주문번호 {order.number || order.id}</p>
      <div className="pos-items">
        {order.items.map((item, index) => (
          <div className="pos-item" key={`${item.id}-${index}`}>
            <div>
              <strong>{item.name || `상품 ${item.id}`}</strong>
              <span>수량 {item.quantity}개</span>
            </div>
            <strong>{formatMoney(item.price * item.quantity)}</strong>
          </div>
        ))}
      </div>
      <div className="pos-total">
        <span>총 결제 금액</span>
        <strong>{formatMoney(order.total)}</strong>
      </div>
    </section>
  );
}

function TransferDetails({ order }) {
  return (
    <div className="pos-transfer-details">
      {order.qrUrl ? (
        <img className="pos-qr" src={order.qrUrl} alt="계좌 이체 결제 QR 코드" />
      ) : (
        <div className="pos-qr pos-qr-empty">결제 QR 미등록</div>
      )}
      {order.isDemo && <span className="pos-demo-label">테스트 QR · 실제 결제 불가</span>}
      <div className="pos-bank-details">
        <span>{order.bank || '은행 정보 미등록'}</span>
        <strong>{order.account || '계좌 정보 미등록'}</strong>
        {order.accountHolder && <span>예금주 {order.accountHolder}</span>}
      </div>
      <p>입금 확인 후 결제 완료 버튼을 눌러주세요.</p>
    </div>
  );
}

function PaymentPanel({ order, disabled, runAction }) {
  const isCash = order.method === PAYMENT_METHOD.CASH;
  function handleChangeMethod() {
    return runAction(() => posApi.changePayment(order.id, nextPaymentMethod(order.method)));
  }
  function handleComplete() {
    return runAction(() => posApi.completeOrder(order.id));
  }
  return (
    <section className="pos-panel pos-payment-panel">
      <p className="pos-kicker">PAYMENT / {isCash ? 'CASH' : 'TRANSFER'}</p>
      <h2>{isCash ? '현금 결제' : '계좌 이체'}</h2>
      {isCash ? (
        <div className="pos-cash-details">
          <div className="pos-cash-icon" aria-hidden="true">₩</div>
          <strong>{formatMoney(order.total)}</strong>
          <p>현금을 수령한 후 확인을 눌러주세요.</p>
        </div>
      ) : <TransferDetails order={order} />}
      <div className="pos-actions">
        <button className="pos-secondary" disabled={disabled} onClick={handleChangeMethod}>
          {isCash ? '계좌 이체로 전환' : '현금 결제하기'}
        </button>
        <button className="pos-primary" disabled={disabled} onClick={handleComplete}>
          {isCash ? '확인 · 현금 수령 완료' : '입금 확인 · 결제 완료'}
        </button>
      </div>
    </section>
  );
}

export default function CheckoutDisplay({ order, disabled, runAction }) {
  function handleConfirm() {
    return runAction(() => posApi.confirmOrder(order.id));
  }
  const isPayment = order.stage === POS_STAGE.PAYMENT;
  return (
    <section className="pos-checkout">
      <div className="pos-checkout-heading">
        <div><p className="pos-kicker">BOOTH DESK / 999</p><h1>계산대</h1></div>
        <span className="pos-step">{isPayment ? '02 / 결제' : '01 / 주문 확인'}</span>
      </div>
      <div className="pos-checkout-grid">
        <OrderSummary order={order} />
        {isPayment ? (
          <PaymentPanel order={order} disabled={disabled} runAction={runAction} />
        ) : (
          <section className="pos-panel pos-review-panel">
            <p className="pos-kicker">READY TO CHECKOUT</p>
            <h2>주문을 확인해주세요</h2>
            <p>상품과 금액을 확인한 후 결제를 진행합니다.</p>
            <button className="pos-primary" disabled={disabled} onClick={handleConfirm}>확인 · 결제 진행</button>
          </section>
        )}
      </div>
    </section>
  );
}
