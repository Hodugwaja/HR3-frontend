// 광선 편대가 향하는 방향입니다. CSS의 로컬 Y축 음의 방향으로 이동합니다.
export const FLIGHT_DIRECTION = Object.freeze({
  UP: 'UP',
  UP_LEFT: 'UP_LEFT',
  UP_RIGHT: 'UP_RIGHT',
});

export const DEFAULT_FLIGHT = Object.freeze({
  direction: FLIGHT_DIRECTION.UP,
  durationMs: 3000,
});

// 너무 빠르거나 카드 재생 시간보다 긴 설정은 제한합니다.
export function getFlightSettings(flight) {
  const direction = Object.values(FLIGHT_DIRECTION).includes(flight?.direction)
    ? flight.direction
    : DEFAULT_FLIGHT.direction;
  const duration = flight?.durationMs;
  const durationMs = Number.isFinite(duration)
    ? Math.max(1200, Math.min(5000, duration))
    : DEFAULT_FLIGHT.durationMs;

  return { direction, durationMs };
}
