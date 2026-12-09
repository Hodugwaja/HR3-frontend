import React, { useEffect, useRef, useState } from 'react';
import { POS_MODE } from './config';
import { ORDERS_CONFRIM } from '../domain/orderConfirmation.js';
import { posApi } from '../api/pos';
import CheckoutDisplay from './CheckoutDisplay';
import RosterDisplay from './RosterDisplay';
import usePosStatus from './usePosStatus';
import './pos.css';

export default function PosScreen({ fullscreenNotice }) {
  const { status, connectionError, actionError, isBusy, runAction } = usePosStatus();
  const previous = useRef(null);
  const [completeNumber, setCompleteNumber] = useState(null);
  const [checking, setChecking] = useState(false);
  const [resultError, setResultError] = useState('');
  const currentNumber = status?.order?.ordersNumber;
  const currentStage = status?.order?.ordersConfrim;
  useEffect(() => {
    if (!status) return;
    const last = previous.current;
    // POS는 직원이 실제 결제를 완료했는지 확인한 경우에만 완료 장면을 표시합니다.
    if (last?.ordersConfrim === ORDERS_CONFRIM.CONFIRMED && last.ordersNumber !== currentNumber) {
      let active = true;
      setChecking(true);
      posApi.getOrderResult(last.ordersNumber).then(result => {
        if (active && (result?.ordersRemittance === true || result?.ordersRemittance === 1)) setCompleteNumber(last.ordersNumber);
      }).catch(error => { if (active) setResultError(error.message); }).finally(() => { if (active) { previous.current = status.order; setChecking(false); } });
      return () => { active = false; };
    }
    previous.current = status.order;
    setChecking(false);
  }, [currentNumber, currentStage, status?.mode]);
  useEffect(() => {
    if (completeNumber === null) return;
    const timer = setTimeout(() => setCompleteNumber(null), 3000);
    return () => clearTimeout(timer);
  }, [completeNumber]);
  let scene;
  if (completeNumber !== null) scene = <div className="customer-background"><section className="customer-sheet customer-complete"><h1>결제완료</h1><p>감사합니다~</p></section></div>;
  else if (!status || checking) scene = <div className="pos-empty"><h1>계산대 연결 중</h1><p>서버 상태를 확인하고 있습니다.</p></div>;
  else if (status.mode === POS_MODE.IDLE) scene = <RosterDisplay />;
  else if (status.pending) scene = <div className="pos-empty"><h1>거래 내역 준비 중</h1><p>주문 정보가 등록될 때까지 기다려주세요.</p></div>;
  else scene = <CheckoutDisplay key={status.order.ordersNumber} order={status.order} disabled={isBusy || Boolean(connectionError)} runAction={runAction} />;
  return <div className="pos-screen">{scene}{(connectionError || actionError || resultError) && <div className="pos-error" role="alert">{connectionError || actionError || resultError}</div>}{fullscreenNotice && <div className="pos-fullscreen-notice" role="status">{fullscreenNotice}</div>}</div>;
}
