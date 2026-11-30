import { useEffect, useState } from 'react';

// 조회 및 선택적 주기 갱신을 담당합니다. 동시에 두 요청을 보내지 않습니다.
export function useLoad(loader, interval = 0) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let running = false;

    async function refresh() {
      if (running) return;
      running = true;
      try {
        const result = await loader();
        if (active) {
          setData(result);
          setError('');
        }
      } catch (error) {
        if (active) setError(error.message);
      } finally {
        running = false;
      }
    }

    refresh();
    const timer = interval ? setInterval(refresh, interval) : null;
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [loader, interval]);

  return { data, setData, error, setError };
}
