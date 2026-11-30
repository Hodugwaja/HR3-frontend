// 광선은 인물보다 뒤에 배치합니다. 기본값은 화면 크기에 맞춰 CSS에서 결정합니다.
const DEFAULT_TRAILS = [
  { left: 16, top: 58, delay: 180, opacity: 0.44 },
  { left: 32, top: 52, delay: 90, opacity: 0.54 },
  { left: 50, top: 45, delay: 0, opacity: 0.62 },
  { left: 68, top: 52, delay: 120, opacity: 0.52 },
  { left: 84, top: 58, delay: 230, opacity: 0.42 },
];

const ANGLES = { UP: -90, UP_LEFT: -125, UP_RIGHT: -55 };

function bounded(value, fallback, min, max) {
  return Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

function color(value, fallback) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value
    : fallback;
}

// 서버에서 개별 광선의 설정을 생략하면 기존 colors.trails와 flight 설정을 사용합니다.
export function getLightTrailStyles(trails, flight) {
  const custom = Array.isArray(trails) ? trails.slice(0, 7) : DEFAULT_TRAILS;
  const defaultAngle = ANGLES[flight?.direction] ?? ANGLES.UP;
  const duration = flight?.durationMs ?? 3000;

  return custom.map((trail, index) => {
    const defaults = DEFAULT_TRAILS[index % DEFAULT_TRAILS.length];
    const colorIndex = index % 5 + 1;
    const angle = bounded(trail?.angle, defaultAngle, -180, 0);
    const style = {
      '--trail-left': `${bounded(trail?.left, defaults.left, 0, 100)}%`,
      '--trail-top': `${bounded(trail?.top, defaults.top, 0, 100)}%`,
      // 로컬 위쪽(-Y)이 실제 진행 방향과 일치하도록 회전합니다.
      '--trail-rotation': `${angle + 90}deg`,
      '--trail-duration': `${bounded(trail?.duration, duration, 1200, 5000)}ms`,
      '--trail-delay': `${bounded(trail?.delay, defaults.delay, 0, 1500)}ms`,
      '--trail-opacity': bounded(trail?.opacity, defaults.opacity, 0, 0.85),
      '--trail-color': color(trail?.color, `var(--roster-line-${colorIndex})`),
      '--trail-core-color': color(trail?.coreColor, `var(--roster-line-core-${colorIndex})`),
      '--trail-blur': `${bounded(trail?.blur, 0.45, 0, 3)}px`,
    };

    if (Number.isFinite(trail?.length)) {
      style['--trail-length'] = `${bounded(trail.length, 100, 20, 400)}px`;
    }
    if (Number.isFinite(trail?.thickness)) {
      style['--trail-thickness'] = `${bounded(trail.thickness, 2, 1, 8)}px`;
    }

    return style;
  });
}
