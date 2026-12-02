import React from 'react';
import { Money, Notice } from '../components/common';

function TransferDetails({ order }) {
  return (
    <div className="payment-box">
      <h2>계좌 이체</h2>
      <p>{order.boothAccountBank}</p>
      <strong>{order.boothAccountNumber}</strong>
      {order.boothAccountDepositor && <p>예금주 {order.boothAccountDepositor}</p>}
      {order.paymentQrUrl ? (
        <img className="qr" src={order.paymentQrUrl} alt="결제용 QR 코드" />
      ) : (
        <div className="qr-placeholder">결제 QR 영역<br /><small>실제 QR 연동 필요</small></div>
      )}
      {order.isDemo && <p className="muted">테스트 QR · 실제 결제 불가</p>}
      <p className="muted">입금 확인 후 완료 처리하세요.</p>
    </div>
  );
}

export default function Payment({ order, isBusy, error, onChangeMethod, onComplete, onCancel }) {
  const isCash = order.ordersPurchaseType === 'CASH';
  return (
    <section className="panel narrow">
      <h1>결제하기</h1>
      <p className="muted">주문 금액</p>
      <div className="amount"><Money value={order.ordersCost} /></div>
      <Notice error={error} />
      {isCash ? (
        <div className="payment-box">
          <h2>현금 결제</h2>
          <p>현금을 받은 후 확인 버튼을 눌러주세요.</p>
        </div>
      ) : <TransferDetails order={order} />}
      <div className="stack">
        <button className="secondary" disabled={isBusy} onClick={onChangeMethod}>{isCash ? '계좌 이체로 전환' : '현금 결제하기'}</button>
        <button disabled={isBusy} onClick={onComplete}>{isCash ? '오케이 · 현금 수령 완료' : '입금 확인 · 주문 완료'}</button>
        <button className="ghost" disabled={isBusy} onClick={onCancel}>주문 취소</button>
      </div>
    </section>
  );
}
