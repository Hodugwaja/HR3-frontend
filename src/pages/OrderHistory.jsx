import React from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice, Money } from '../components/common';
export default function OrderHistory() {
  const { data, error } = useLoad(api.orders, 3000);
  return <><h1>계산현황</h1><Notice error={error}/>{!data && !error && <p>불러오는 중…</p>}{data?.length === 0 && <p>계산 내역이 없습니다.</p>}<div className="history-list">{data?.map(order => <details key={order.ordersNumber}><summary>거래번호 {order.ordersNumber} · <Money value={order.ordersCost}/> · {order.ordersRemittance ? '결제 완료' : ['수정 중', '확인 대기', '결제 진행 중'][order.ordersConfrim]}</summary>{order.ordersContents?.flatMap(content => content.ordersContentItems ?? []).map(item => <p key={item.ordersContentItemNumber}>{item.productName} ({item.productItemName}) × {item.productCount}</p>)}</details>)}</div></>;
}
