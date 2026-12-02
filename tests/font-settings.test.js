import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FONTS, FONT_FIELDS, FONT_STORAGE_KEY, normalizeFontSettings, readFontSettings, saveFontSettings, getFontVariables } from '../src/settings/fontSettings.js';
import { canOpenPage, ROLE } from '../src/auth/permissions.js';

test('폰트 기본값 및 허용 목록 검증', () => {
  const settings = normalizeFontSettings({ uiFont: 'mono', rosterNumberFont: 'serif', rosterSurnameFont: 'invalid', unknown: 'custom' });
  assert.equal(settings.uiFont, 'mono');
  assert.equal(settings.rosterNumberFont, 'serif');
  assert.equal(settings.rosterSurnameFont, 'nanum');
  assert.equal(Object.keys(settings).length, FONT_FIELDS.length);
  assert.equal(normalizeFontSettings(null).uiFont, 'nanum');
  const variables = getFontVariables(settings);
  assert.match(variables['--font-default'], /monospace/);
  assert.match(variables['--font-roster-number'], /Georgia/);
  assert.match(variables['--font-roster-surname'], /Nanum Gothic/);
});

test('폰트 저장/복원 및 잘못된 저장 데이터 fallback', () => {
  const map = new Map();
  const storage = { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) };
  assert.deepEqual(readFontSettings(storage), DEFAULT_FONTS);
  saveFontSettings({ rosterBoothFont: 'custom' }, storage);
  assert.equal(readFontSettings(storage).rosterBoothFont, 'custom');
  map.set(FONT_STORAGE_KEY, 'broken');
  assert.deepEqual(readFontSettings(storage), DEFAULT_FONTS);
});

test('폰트 설정은 로그인한 운영 계정만 접근', () => {
  assert.equal(canOpenPage(ROLE.GUEST, 'fonts'), false);
  assert.equal(canOpenPage(ROLE.USER, 'fonts'), true);
  assert.equal(canOpenPage(ROLE.POS, 'fonts'), true);
});
