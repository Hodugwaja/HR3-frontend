// DB에 없는 브라우저별 UI 설정입니다. 폰트를 추가할 때 이 목록과 fonts.css를 수정합니다.
export const FONT_OPTIONS = Object.freeze([
  { id: 'nanum', label: '나눔고딕', family: '"Nanum Gothic", "NanumGothic", "나눔고딕", "Malgun Gothic", sans-serif' },
  { id: 'system', label: '시스템 기본', family: 'system-ui, -apple-system, "Noto Sans KR", sans-serif' },
  { id: 'sans', label: 'Arial · 고딕', family: 'Arial, "Malgun Gothic", sans-serif' },
  { id: 'serif', label: 'Georgia · 명조', family: 'Georgia, "Batang", serif' },
  { id: 'mono', label: '고정폭', family: 'ui-monospace, Consolas, monospace' },
  { id: 'custom', label: '사용자 폰트 (설치 필요)', family: '"BoothCustom", system-ui, sans-serif' },
]);

export const FONT_FIELDS = Object.freeze([
  { key: 'uiFont', label: '전체 UI 및 계산대', css: '--font-default' },
  { key: 'rosterNumberFont', label: '큰 기수 숫자', css: '--font-roster-number' },
  { key: 'rosterSurnameFont', label: '영문 성씨', css: '--font-roster-surname' },
  { key: 'rosterGivenNameFont', label: '영문 이름', css: '--font-roster-given-name' },
  { key: 'rosterLabelFont', label: '작은 기수 · 한글 이름', css: '--font-roster-label' },
  { key: 'rosterBoothFont', label: '하단 부스명', css: '--font-roster-booth' },
]);

export const FONT_STORAGE_KEY = 'booth.fontPreferences.v2';
export const DEFAULT_FONTS = Object.freeze(Object.fromEntries(
  FONT_FIELDS.map(({ key }) => [key, 'nanum'])
));

export function normalizeFontSettings(settings = {}) {
  return Object.fromEntries(FONT_FIELDS.map(({ key }) => {
    const value = settings?.[key];
    const exists = FONT_OPTIONS.some(font => font.id === value);
    return [key, exists ? value : DEFAULT_FONTS[key]];
  }));
}

export function readFontSettings(storage) {
  try {
    return normalizeFontSettings(JSON.parse(storage.getItem(FONT_STORAGE_KEY)));
  } catch {
    return { ...DEFAULT_FONTS };
  }
}

export function saveFontSettings(settings, storage) {
  storage.setItem(FONT_STORAGE_KEY, JSON.stringify(normalizeFontSettings(settings)));
}

export function getFontVariables(settings) {
  const normalized = normalizeFontSettings(settings);
  return Object.fromEntries(FONT_FIELDS.map(({ key, css }) => {
    const font = FONT_OPTIONS.find(option => option.id === normalized[key]);
    return [css, font.family];
  }));
}
