// 비로그인 사용자는 GUEST 역할로 처리합니다.
export const ROLE = Object.freeze({ GUEST: 'GUEST', USER: 'USER', POS: 'POS' });

export const MENUS = [
  { id: 'inventory', label: '재고현황', roles: [ROLE.GUEST, ROLE.USER, ROLE.POS] },
  { id: 'participants', label: '참가자 현황', roles: [ROLE.GUEST, ROLE.USER, ROLE.POS] },
  { id: 'order', label: '계산관리', roles: [ROLE.USER] },
  { id: 'history', label: '계산현황', roles: [ROLE.USER] },
  { id: 'staff', label: '스태프 현황', roles: [ROLE.USER] },
  { id: 'display', label: '포스기', roles: [ROLE.POS] },
  { id: 'password', label: '비밀번호 변경', roles: [ROLE.USER, ROLE.POS] },
  { id: 'fonts', label: '폰트 설정', roles: [ROLE.USER, ROLE.POS] },
  { id: 'login', label: '로그인', roles: [ROLE.GUEST] },
];

export function getRole(account) {
  return account?.staffAdminType === ROLE.USER || account?.staffAdminType === ROLE.POS
    ? account.staffAdminType
    : ROLE.GUEST;
}

export function canEditInventory(role) {
  return role === ROLE.USER || role === ROLE.POS;
}

export function canEditParticipants(role) {
  return role === ROLE.USER;
}

export function getDefaultPage(role) {
  return role === ROLE.POS ? 'display' : 'inventory';
}

export function canOpenPage(role, page) {
  return MENUS.some(menu => menu.id === page && menu.roles.includes(role));
}
