import React, { useState } from 'react';
import { posApi } from '../api/pos';
import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';
import { accountImageUrl } from './config.js';

const formatMoney = value => Number(value).toLocaleString('ko-KR');
function OrderSummary({ order, disabled, runAction }) {
  const items = order.ordersContents.flatMap(content => content.ordersContentItems);
  return <section className="customer-sheet customer-review">
    <h1>거래 요약 ({order.ordersNumber})</h1>
    <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>물품</th><th>단가</th><th>개수</th><th>총 금액</th></tr></thead><tbody>{items.map(item => <tr key={item.ordersContentItemNumber ?? item.productItemNumber}><th>{item.productName}({item.productItemName})</th><td>{formatMoney(item.productCost)}</td><td>{item.productCount}</td><td>{formatMoney(item.productCost * item.productCount)}</td></tr>)}</tbody></table></div>
    <div className="customer-total">총 금액 <strong>{formatMoney(order.ordersCost)}</strong></div>
    <div className="transaction-actions"><button disabled={disabled} onClick={() => runAction(() => posApi.confirmOrder(order.ordersNumber))}>확인 (OK)</button></div>
    <p className="danger-text customer-help">수정이 필요하면 확인 버튼을 누르지 말고 직원에게 말씀해주세요.</p>
  </section>;
}
function TransferDetails({ order }) {
  const [failed, setFailed] = useState(false);
  const source = accountImageUrl(order.eventAccountImage);
  return <><div className="customer-qr-wrap">{source && !failed ? <img className="customer-qr" src={source} alt="계좌 이체 안내 이미지" onError={() => setFailed(true)} /> : <div className="customer-qr-placeholder">계좌 이미지를 불러올 수 없습니다. 직원에게 문의해주세요.</div>}</div>{order.isDemo && <small>테스트 QR · 실제 결제 불가</small>}<strong>결제 금액 : {formatMoney(order.ordersCost)}원</strong><p>{source && !failed ? '표시된 계좌로 결제한 후 직원에게 보여주세요.' : '직원에게 결제 방법을 확인해주세요.'}</p></>;
}
export default function CheckoutDisplay({ order, disabled, runAction }) {
  if (order.ordersConfrim !== ORDERS_CONFRIM.CONFIRMED) return <div className="customer-background"><OrderSummary order={order} disabled={disabled} runAction={runAction}/></div>;
  return <div className="customer-background"><section className="customer-sheet customer-payment"><h1>결제 ({order.ordersNumber})</h1><div className="customer-payment-center">{order.isDemo && order.ordersPurchaseType === 'CASH' ? <><h2>현금 결제</h2><strong>{formatMoney(order.ordersCost)}원</strong><p>직원에게 현금을 전달해주세요.</p></> : <TransferDetails key={order.eventAccountImage} order={order}/>}</div></section></div>;
}
