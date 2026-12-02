// 서버 색상은 HEX 6자리만 허용합니다. 기존 V5 응답도 계속 사용할 수 있습니다.
export const DEFAULT_ROSTER_COLORS = Object.freeze({
  background: '#000000',
  text: '#666989',
  line: '#28B8E3',
  footer: '#666989',
  footerText: '#08090E',
});

function validColor(value, fallback) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value
    : fallback;
}

export function getRosterColors(colors) {
  const result = { ...DEFAULT_ROSTER_COLORS };

  for (const key of Object.keys(result)) {
    result[key] = validColor(colors?.[key], result[key]);
  }

  return result;
}

// 개별 색상이 없다면 공통 text / line 색상을 사용합니다.
// 광선은 5개까지 각각 다른 색과 코어 색을 가질 수 있습니다.
export function getRosterThemeStyle(colors) {
  const theme = getRosterColors(colors);
  const style = {
    '--roster-bg': theme.background,
    '--roster-ink': theme.text,
    '--roster-surname': validColor(colors?.surname, theme.text),
    '--roster-given-name': validColor(colors?.givenName, theme.text),
    '--roster-number': validColor(colors?.number, theme.text),
    '--roster-number-flash': validColor(colors?.numberFlash, '#FFFFFF'),
    '--roster-label': validColor(colors?.label, theme.text),
    '--roster-line': theme.line,
    '--roster-line-core': validColor(colors?.lineCore, '#FFFFFF'),
    '--roster-footer': theme.footer,
    '--roster-footer-text': theme.footerText,
  };

  // 좌측 바깥부터 우측 바깥까지 각 광선의 메인 색과 빛나는 코어 색을 지정합니다.
  for (let index = 0; index < 5; index += 1) {
    style[`--roster-line-${index + 1}`] = validColor(
      colors?.trails?.[index] ?? colors?.lines?.[index],
      theme.line,
    );
    style[`--roster-line-core-${index + 1}`] = validColor(
      colors?.lineCores?.[index],
      validColor(colors?.lineCore, '#FFFFFF'),
    );
  }

  return style;
}

// DB의 CHAR(6) HEX 값은 # 없이 저장되므로 CSS용으로 변환합니다.
export function normalizeStaffColor(value) {
  return typeof value === 'string' && /^#?[0-9a-f]{6}$/i.test(value)
    ? `#${value.replace(/^#/, '')}`
    : undefined;
}

// DB 색상이 우선입니다. DB에 없는 연출 세부 설정만 colors로 받습니다.
export function getMemberColors(member) {
  const personal = normalizeStaffColor(member.staffPersonalColor);
  const secondary = normalizeStaffColor(member.staffSecondaryColor);
  return {
    ...member.colors,
    ...(personal ? { text: personal, surname: personal, number: personal, label: personal } : {}),
    ...(secondary ? { givenName: secondary, line: secondary, footer: secondary } : {}),
  };
}
