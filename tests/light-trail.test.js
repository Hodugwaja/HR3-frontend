import test from 'node:test';
import assert from 'node:assert/strict';
import { getLightTrailStyles } from '../src/pos/lightTrailSettings.js';

test('기본 광선 5개는 백엔드의 색상 변수와 비행 방향을 사용', () => {
  const styles = getLightTrailStyles(undefined, { direction: 'UP', durationMs: 3000 });
  assert.equal(styles.length, 5);
  assert.equal(styles[0]['--trail-rotation'], '0deg');
  assert.equal(styles[0]['--trail-color'], 'var(--roster-line-1)');
  assert.equal(styles[4]['--trail-duration'], '3000ms');
});

test('개별 광선 데이터와 오류 값 제한', () => {
  const [style] = getLightTrailStyles([{ color: '#AABBCC', angle: -135, opacity: 3, duration: 50, length: 100 }]);
  assert.equal(style['--trail-color'], '#AABBCC');
  assert.equal(style['--trail-rotation'], '-45deg');
  assert.equal(style['--trail-opacity'], 0.85);
  assert.equal(style['--trail-duration'], '1200ms');
  assert.equal(style['--trail-length'], '100px');
  assert.deepEqual(getLightTrailStyles([]), []);
});
