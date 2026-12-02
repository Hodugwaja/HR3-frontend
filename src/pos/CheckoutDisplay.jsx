import React, { useState } from 'react';
import { posApi } from '../api/pos';
import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';

const formatMoney = value => Number(value).toLocaleString('ko-KR');
function OrderSummary({ order, disabled, runAction }) {
  const items = order.ordersContents.flatMap(content => content.ordersContentItems);
  return <section className="customer-sheet customer-review">
    <h1>거래 요약 ({order.ordersNumber})</h1>
    <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>물품</th><th>단가</th><th>개수</th><th>총 금액</th></tr></thead><tbody>{items.map(item => <tr key={item.ordersContentItemNumber ?? item.productItemNumber}><th>{item.productName}({item.productItemName})</th><td>{formatMoney(item.productCost)}</td><td>{item.productCount}</td><td>{formatMoney(item.productCost * item.productCount)}</td></tr>)}</tbody></table></div>
    <div className="customer-total">총 금액 <strong>{formatMoney(order.ordersCost)}</strong></div>
    <div className="transaction-actions"><button className="warning-button" disabled={disabled} onClick={() => runAction(() => posApi.requestCorrection(order.ordersNumber))}>수정 필요</button><button disabled={disabled} onClick={() => runAction(() => posApi.confirmOrder(order.ordersNumber))}>확정</button></div>
    <p className="danger-text customer-help">수정 필요 시 직원에게 말씀드리고 눌러주세요</p>
  </section>;
}
function TransferDetails({ order }) {
  const [failed, setFailed] = useState(false);
  const qr = order.paymentQrUrl;
  // 경로만 받은 경우 계좌 이미지 폴더의 파일명으로 처리합니다.
  const source = qr && !/[/\\:?#]/.test(qr) ? `/images/main/account/${encodeURIComponent(qr)}` : qr;
  return <><div className="customer-qr-wrap">{source && !failed ? <img className="customer-qr" src={source} alt="계좌 이체 결제 QR 코드" onError={() => setFailed(true)} /> : <div className="customer-qr-placeholder">QR 미등록</div>}</div>{order.isDemo && <small>테스트 QR · 실제 결제 불가</small>}<strong>결제 금액 : {formatMoney(order.ordersCost)}원</strong><div className="customer-account"><span>{order.boothAccountBank} ({order.boothAccountDepositor})</span><b>{order.boothAccountNumber || '계좌 미등록'}</b></div><p>결제 완료 후 직원에게 보여주세요</p></>;
}
export default function CheckoutDisplay({ order, disabled, runAction }) {
  if (order.ordersConfrim !== ORDERS_CONFRIM.CONFIRMED) return <div className="customer-background"><OrderSummary order={order} disabled={disabled} runAction={runAction}/></div>;
  return <div className="customer-background"><section className="customer-sheet customer-payment"><h1>결제 ({order.ordersNumber})</h1><div className="customer-payment-center">{order.ordersPurchaseType === 'CASH' ? <><h2>현금 결제</h2><strong>{formatMoney(order.ordersCost)}원</strong><p>직원에게 현금을 전달해주세요.</p></> : <TransferDetails key={order.paymentQrUrl} order={order}/>}</div></section></div>;
}
