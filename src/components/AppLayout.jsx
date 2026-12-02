import React from 'react';
import { MENUS, ROLE } from '../auth/permissions';
import NewsTicker from './NewsTicker';

export default function AppLayout({ account, role, page, onNavigate, onLogout, children, isKiosk, onEnterKiosk, onKioskTap }) {
  const isGuest = role === ROLE.GUEST;
  const isPos = role === ROLE.POS;
  const menus = MENUS.filter(menu => menu.roles.includes(role) && !['login', 'password', 'fonts', 'staff'].includes(menu.id));
  const showNews = ['inventory', 'participants'].includes(page);
  return (
    <div className={`shell hr-shell ${isKiosk ? 'kiosk-shell' : ''}`} onClick={isKiosk ? onKioskTap : undefined}>
      {!isKiosk && (
        <>
          <header className="hr-header">
            <strong className="brand">휴머의 릴레이 창작단3</strong>
            <nav aria-label="주 메뉴">
              {menus.map(menu => (
                <button key={menu.id} aria-current={page === menu.id ? 'page' : undefined} onClick={() => onNavigate(menu.id)}>{menu.label}</button>
              ))}
            </nav>
            <div className="hr-account">
              {isPos && page === 'display' && <button onClick={onEnterKiosk}>전체화면</button>}
              {isGuest ? <button onClick={() => onNavigate('login')}>로그인</button> : (
                <>
                  <button onClick={onLogout}>{isPos ? 'POS' : account.staffId.toUpperCase()} / 로그아웃</button>
                  <details className="hr-settings"><summary aria-label="설정">⚙</summary><div><button onClick={() => onNavigate('password')}>비밀번호 변경</button><button onClick={() => onNavigate('fonts')}>폰트 설정</button>{!isPos && <button onClick={() => onNavigate('staff')}>스태프 현황</button>}</div></details>
                </>
              )}
            </div>
          </header>
          {showNews ? <NewsTicker /> : <div className="news-space" />}
        </>
      )}
      <main className={`content page-${page} ${page === 'display' ? 'display-content' : ''}`}>{children}</main>
    </div>
  );
}
