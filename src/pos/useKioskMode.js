import { useEffect, useRef, useState } from 'react';
import { TRIPLE_TAP_WINDOW_MS } from './config';

// 브라우저가 전체화면 API를 허용하지 않아도 CSS 전광판 모드는 유지됩니다.
export default function useKioskMode() {
  const [isKiosk, setIsKiosk] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState('');
  const taps = useRef([]);
  const wasNativeFullscreen = useRef(false);
  const wantsFullscreen = useRef(false);

  async function enterKiosk() {
    wantsFullscreen.current = true;
    setIsKiosk(true);
    setFullscreenNotice('');
    taps.current = [];
    const root = document.documentElement;
    if (document.fullscreenElement) return;
    try {
      if (!root.requestFullscreen) throw new Error('Fullscreen unavailable');
      await root.requestFullscreen();
      if (!wantsFullscreen.current && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      if (wantsFullscreen.current) {
        setFullscreenNotice('브라우저 제한으로 화면 채우기 모드를 사용 중입니다.');
      }
    }
  }

  async function exitKiosk() {
    wantsFullscreen.current = false;
    setIsKiosk(false);
    setFullscreenNotice('');
    taps.current = [];
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // 브라우저가 종료를 거부하더라도 Header는 복구합니다.
      }
    }
  }

  function handleTap(event) {
    if (!isKiosk || event.target.closest?.('button, input, select, textarea, a, [role="button"]')) return;
    const now = performance.now();
    taps.current = taps.current.filter(time => now - time <= TRIPLE_TAP_WINDOW_MS);
    taps.current.push(now);
    if (taps.current.length >= 3) void exitKiosk();
  }

  useEffect(() => {
    function handleFullscreenChange() {
      const isNativeFullscreen = Boolean(document.fullscreenElement);
      if (wasNativeFullscreen.current && !isNativeFullscreen) {
        wantsFullscreen.current = false;
        setIsKiosk(false);
        setFullscreenNotice('');
      }
      wasNativeFullscreen.current = isNativeFullscreen;
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        wantsFullscreen.current = false;
        setIsKiosk(false);
        setFullscreenNotice('');
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return { isKiosk, fullscreenNotice, enterKiosk, exitKiosk, handleTap };
}
