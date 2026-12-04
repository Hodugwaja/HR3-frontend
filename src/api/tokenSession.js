// JWT는 인증 헤더에만 사용합니다. 서버의 검증을 대신하지 않습니다.
// 비밀번호와 원본 로그인 응답은 저장하지 않습니다.
const SESSION_KEY = 'booth.hr3.session.v1';
let currentSession = null;

function getStorage() {
  try { return globalThis.sessionStorage; }
  catch { return undefined; }
}

export function normalizeAccount(account) {
  console.log(account)
  if (typeof account?.staffId !== 'string' || !account.staffId ||
      !['USER', 'POS'].includes(account.staffAdminType)) {
    throw new Error('로그인 응답의 staffId / staffAdminType(USER, POS)을 확인하세요.');
  }
  return { staffId: account.staffId, staffAdminType: account.staffAdminType };
}

// 실제 로그인 응답이 다르면 이 함수만 원본 명세에 맞춰 수정합니다.
// token/accessToken, account/user/직접 필드는 미확인 응답에 대한 호환 가정입니다.
export function parseBearerLogin(response) {
  const payload = response?.data ?? response;
  const token = payload?.accessToken ?? payload?.token;
  const account = normalizeAccount(payload?.account ?? payload?.user ?? payload);
  console.log(token);
  if (typeof token !== 'string' || !token.trim() || /\s/.test(token)) {
    throw new Error('로그인 응답의 JWT token/accessToken 필드를 확인하세요.');
  }
  return { token, account };
}

function isExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000;
  } catch {
    // 디코딩할 수 없는 토큰도 서버가 검증해야 합니다.
    return false;
  }
}

export function writeTokenSession(session, storage = getStorage()) {
  currentSession = { token: session.token, account: normalizeAccount(session.account) };
  try { storage?.setItem(SESSION_KEY, JSON.stringify(currentSession)); }
  catch { /* 저장 제한 환경에서는 현재 탭 메모리만 사용 */ }
}

export function clearTokenSession(storage = getStorage()) {
  currentSession = null;
  try { storage?.removeItem(SESSION_KEY); }
  catch { /* 메모리 세션은 이미 제거됨 */ }
}

export function readTokenSession(storage = getStorage()) {
  try {
    const session = currentSession ?? JSON.parse(storage?.getItem(SESSION_KEY) ?? 'null');
    if (!session || typeof session.token !== 'string' || !session.token.trim() || /\s/.test(session.token) || isExpired(session.token)) {
      clearTokenSession(storage);
      return null;
    }
    return { token: session.token, account: normalizeAccount(session.account) };
  } catch {
    clearTokenSession(storage);
    return null;
  }
}
