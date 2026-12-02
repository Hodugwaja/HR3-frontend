export const STAFF_STATUS_OPTIONS = ['부스 대기', '자리 비움', '휴식 중', '금일 불참', '기타'];
export function limitText(value, max = 15) { return Array.from(String(value ?? '')).slice(0, max).join(''); }
export function profileColor(value, fallback) { return /^#?[0-9a-f]{6}$/i.test(value ?? '') ? `#${value.replace('#', '')}` : fallback; }
export function safeLink(value) {
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; } catch { return null; }
}
// SNSFullname은 SQL 사용자 정의 결과: 서비스 도메인 또는 URL.
export function brandLogoUrl(snsFullname, clientId) {
  if (!clientId || !snsFullname) return null;
  try {
    const url = new URL(snsFullname.includes('://') ? snsFullname : `https://${snsFullname}`);
    if (!['http:', 'https:'].includes(url.protocol) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname)) return null;
    return `https://cdn.brandfetch.io/${url.hostname}/w/48/h/48/icon?c=${encodeURIComponent(clientId)}`;
  } catch { return null; }
}
