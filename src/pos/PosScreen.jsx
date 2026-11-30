import React from 'react';
import { POS_MODE } from './config';
import CheckoutDisplay from './CheckoutDisplay';
import RosterDisplay from './RosterDisplay';
import usePosStatus from './usePosStatus';
import './pos.css';

export default function PosScreen({ fullscreenNotice }) {
  const { status, connectionError, actionError, isBusy, runAction } = usePosStatus();
  return (
    <div className="pos-screen">
      {!status ? (
        <div className="pos-empty"><h1>계산대 연결 중</h1><p>서버 상태를 확인하고 있습니다.</p></div>
      ) : status.mode === POS_MODE.IDLE ? (
        <RosterDisplay />
      ) : (
        <CheckoutDisplay
          key={status.order.id}
          order={status.order}
          disabled={isBusy || Boolean(connectionError)}
          runAction={runAction}
        />
      )}
      {(connectionError || actionError) && (
        <div className="pos-error" role="alert">{connectionError || actionError}</div>
      )}
      {fullscreenNotice && <div className="pos-fullscreen-notice" role="status">{fullscreenNotice}</div>}
    </div>
  );
}
