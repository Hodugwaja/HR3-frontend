import { NUMBER_INTRO_MS, ROSTER_TRAVEL_MS, ROSTER_EXIT_MS } from './config.js';

// 화면의 표시 여부는 CSS가 아니라 이 장면 상태로 결정합니다.
export const ROSTER_PHASE = Object.freeze({
  NUMBER: 'NUMBER',
  ROSTER: 'ROSTER',
});

export function scheduleRosterPhase(phase, onNext, timers = globalThis) {
  const duration = phase === ROSTER_PHASE.NUMBER
    ? NUMBER_INTRO_MS
    : ROSTER_TRAVEL_MS + ROSTER_EXIT_MS;

  const timer = timers.setTimeout(onNext, duration);

  // 결제 화면으로 전환하거나 컴포넌트가 제거되면 타이머도 제거합니다.
  return () => timers.clearTimeout(timer);
}
