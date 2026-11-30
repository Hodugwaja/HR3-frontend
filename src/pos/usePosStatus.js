import { useCallback, useEffect, useRef, useState } from 'react';
import { posApi } from '../api/pos';
import { STATUS_INTERVAL_MS, validateStatus } from './config';

export default function usePosStatus() {
  const [status, setStatus] = useState(null);
  const [connectionError, setConnectionError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const isMounted = useRef(false);
  const isPolling = useRef(false);
  const isMutating = useRef(false);
  const revision = useRef(0);

  const poll = useCallback(async () => {
    if (isPolling.current || isMutating.current) return;
    isPolling.current = true;
    const requestRevision = revision.current;
    try {
      const nextStatus = validateStatus(await posApi.getStatus());
      // 결제 요청보다 먼저 시작된 조회 결과로 화면을 되돌리지 않습니다.
      if (!isMounted.current || requestRevision !== revision.current) return;
      setStatus(nextStatus);
      setConnectionError('');
    } catch (error) {
      if (isMounted.current && requestRevision === revision.current) {
        setConnectionError(error.message);
      }
    } finally {
      isPolling.current = false;
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void poll();
    const timer = window.setInterval(poll, STATUS_INTERVAL_MS);
    return () => {
      isMounted.current = false;
      revision.current += 1;
      window.clearInterval(timer);
    };
  }, [poll]);

  // 중복 클릭을 막고, 서버가 반환한 최신 상태를 그대로 반영합니다.
  async function runAction(action) {
    if (isMutating.current || connectionError) return;
    isMutating.current = true;
    revision.current += 1;
    setIsBusy(true);
    setActionError('');
    try {
      const nextStatus = validateStatus(await action());
      if (isMounted.current) {
        setStatus(nextStatus);
        setConnectionError('');
      }
    } catch (error) {
      if (isMounted.current) setActionError(error.message);
    } finally {
      isMutating.current = false;
      if (isMounted.current) {
        setIsBusy(false);
        void poll();
      }
    }
  }

  return { status, connectionError, actionError, isBusy, runAction };
}
