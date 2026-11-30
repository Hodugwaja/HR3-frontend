import { useCallback, useEffect, useRef, useState } from 'react';
import { posApi } from '../api/pos';
import { ROSTER_DURATION_MS } from './config';

// 마지막 카드의 애니메이션이 끝난 시점에만 명단을 새로 요청합니다.
export default function useRoster() {
  const [card, setCard] = useState({ member: null, cycle: 0 });
  const advanceRef = useRef(() => {});
  const advance = useCallback(() => advanceRef.current(), []);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let timer;
    let roster = [];
    let currentIndex = 0;

    function schedule(callback, delay) {
      timer = window.setTimeout(callback, delay);
    }

    function showCurrentMember() {
      if (!active) return;
      setCard(previous => ({
        member: roster[currentIndex],
        cycle: previous.cycle + 1,
      }));
    }

    function advanceMember() {
      if (!active) return;
      if (currentIndex + 1 < roster.length) {
        currentIndex += 1;
        showCurrentMember();
      } else {
        // 서버 응답이 느려도 마지막 카드가 투명한 상태로 멈추지 않도록 합니다.
        setCard(previous => ({ ...previous, member: null }));
        setIsLoading(true);
        void loadRoster();
      }
    }

    async function loadRoster() {
      try {
        const response = await posApi.getRoster();
        if (!Array.isArray(response)) throw new Error('명단 응답 형식 오류');
        if (!active) return;
        roster = response;
        setError('');
      } catch (error) {
        if (!active) return;
        setError(error.message);
        // 일시적인 통신 장애라면 마지막 정상 명단을 재사용합니다.
      }
      if (!active) return;
      setIsLoading(false);
      currentIndex = 0;
      if (roster.length) {
        showCurrentMember();
      } else {
        setCard(previous => ({ ...previous, member: null }));
        schedule(loadRoster, ROSTER_DURATION_MS);
      }
    }

    advanceRef.current = advanceMember;
    void loadRoster();
    return () => {
      advanceRef.current = () => {};
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  return { ...card, error, isLoading, advance };
}
