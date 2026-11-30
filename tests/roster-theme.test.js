import test from 'node:test';
import assert from 'node:assert/strict';
import { getRosterColors, getRosterThemeStyle, DEFAULT_ROSTER_COLORS } from '../src/pos/rosterTheme.js';
import { ROSTER_DURATION_MS, NUMBER_INTRO_MS, ROSTER_INTRO_MS, ROSTER_TRAVEL_MS, ROSTER_EXIT_MS } from '../src/pos/config.js';

test('참가자별 색상 적용 및 누락/오류 값 기본 색상 처리', () => {
  assert.deepEqual(getRosterColors(null), DEFAULT_ROSTER_COLORS);
  const style = getRosterThemeStyle({ text: '#abcdef', line: '#E780FF', footer: 'invalid' });
  assert.equal(style['--roster-ink'], '#abcdef');
  assert.equal(style['--roster-line'], '#E780FF');
  assert.equal(style['--roster-footer'], DEFAULT_ROSTER_COLORS.footer);
  assert.equal(style['--roster-bg'], DEFAULT_ROSTER_COLORS.background);
});

test('기수 인트로 이후 로스터 등장과 이동, 퇴장까지 7.6초 재생', () => {
  assert.equal(ROSTER_TRAVEL_MS, 5000);
  assert.equal(ROSTER_EXIT_MS, 1000);
  assert.ok(ROSTER_INTRO_MS <= ROSTER_TRAVEL_MS);
  assert.equal(ROSTER_DURATION_MS, NUMBER_INTRO_MS + ROSTER_TRAVEL_MS + ROSTER_EXIT_MS);
  assert.equal(ROSTER_DURATION_MS, 7600);
});
