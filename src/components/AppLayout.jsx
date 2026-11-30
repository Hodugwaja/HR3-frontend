import React from 'react';
import { MENUS, ROLE } from '../auth/permissions';

export default function AppLayout({
  account, role, page, onNavigate, onLogout, children,
  isKiosk = false, onEnterKiosk, onKioskTap,
}) {
  const visibleMenus = MENUS.filter(menu => menu.roles.includes(role) && menu.id !== 'login');
  const isGuest = role === ROLE.GUEST;
  const isPos = role === ROLE.POS;
  const accountLabel = isGuest ? '비로그인 · 조회 전용' : isPos ? 'POS · 999' : `${account.id} · USER`;

  return (
    <div className={isKiosk ? 'shell kiosk-shell' : 'shell'} onClick={isKiosk ? onKioskTap : undefined}>
      {!isKiosk && (
        <header>
          <div>
            <strong className="brand">BOOTH DESK</strong>
            <span className="role">{accountLabel}</span>
          </div>
          <div>
            {isPos && page === 'display' && <button onClick={onEnterKiosk}>전체화면</button>}
            {isGuest ? (
              <button onClick={() => onNavigate('login')}>로그인</button>
            ) : (
              <button className="ghost" onClick={onLogout}>로그아웃</button>
            )}
          </div>
        </header>
      )}
      {!isKiosk && (
        <nav aria-label="주 메뉴">
          {visibleMenus.map(menu => (
            <button
              key={menu.id}
              aria-current={page === menu.id ? 'page' : undefined}
              className={page === menu.id ? 'selected' : 'ghost'}
              onClick={() => onNavigate(menu.id)}
            >
              {menu.label}
            </button>
          ))}
        </nav>
      )}
      {/* 같은 main 요소를 유지하여 전체화면 해제 시 결제 상태가 초기화되지 않습니다. */}
      <main className="content">{children}</main>
    </div>
  );
}
