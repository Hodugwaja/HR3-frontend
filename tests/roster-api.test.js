import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchRoster } from '../src/api/rosterApi.js';
import { getFlightSettings } from '../src/pos/flightSettings.js';
import { getRosterThemeStyle } from '../src/pos/rosterTheme.js';

test('실제 fetch 경로와 색상 응답 전달', async () => {
  const data = [{ staffId: '916', staffBaseNumber: 916, colors: { lineCores: ['#FF0000'], numberFlash: '#ABCDEF', trails: ['#FF7700'] } }];
  const result = await fetchRoster({
    baseUrl: '/api',
    useMock: false,
    profile: 'legacy',
    authMode: 'cookie',
    fetcher: async (url, options) => {
      assert.equal(url, '/api/pos/roster');
      assert.equal(options.method, 'GET');
      assert.equal(options.credentials, 'include');
      return { ok: true, status: 200, json: async () => data };
    },
  });
  assert.deepEqual(result, data);
  const style = getRosterThemeStyle(result[0].colors);
  assert.equal(style['--roster-line-core-1'], '#FF0000');
  assert.equal(style['--roster-number-flash'], '#ABCDEF');
  assert.equal(style['--roster-line-1'], '#FF7700');
  assert.equal(style['--roster-line-core-2'], '#FFFFFF');
});

test('광선 방향과 속도 설정 검증', () => {
  assert.deepEqual(getFlightSettings(), { direction: 'UP', durationMs: 3000 });
  assert.deepEqual(getFlightSettings({ direction: 'UP_RIGHT', durationMs: 2000 }), { direction: 'UP_RIGHT', durationMs: 2000 });
  assert.deepEqual(getFlightSettings({ direction: 'invalid', durationMs: 20 }), { direction: 'UP', durationMs: 1200 });
});
