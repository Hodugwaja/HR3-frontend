import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { ROLE, getRole, getDefaultPage, canOpenPage, canEditInventory, canEditParticipants } from './auth/permissions';
import AppLayout from './components/AppLayout';
import { Notice } from './components/common';
import { Login, Password } from './pages/Auth';
import Inventory from './pages/Inventory';
import Participants from './pages/Participants';
import Staff from './pages/Staff';
import Order from './pages/Order';
import OrderHistory from './pages/OrderHistory';
import PosScreen from './pos/PosScreen';
import useKioskMode from './pos/useKioskMode';
import useFontSettings from './settings/useFontSettings.js';
import FontSettings from './pages/FontSettings.jsx';

export default function App() {
  const [account, setAccount] = useState(undefined);
  const [page, setPage] = useState('inventory');
  const [order, setOrder] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');
  const role = getRole(account);
  const kiosk = useKioskMode();
  const fontPreferences = useFontSettings();

  // 세션이 없더라도 공개 화면을 사용할 수 있습니다.
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const session = await api.session();
        if (!active) return;
        setAccount(session);
        setPage(getDefaultPage(getRole(session)));
        if (getRole(session) === ROLE.POS) void kiosk.enterKiosk();
      } catch (error) {
        if (!active) return;
        setAccount(null);
        setError(error.message);
      }
    }
    restoreSession();
    return () => { active = false; };
  }, []);

  function handleLogin(session) {
    setAccount(session);
    setPage(getDefaultPage(getRole(session)));
    setError('');
    if (getRole(session) === ROLE.POS) void kiosk.enterKiosk();
  }

  function navigate(nextPage) {
    if (!canOpenPage(role, nextPage)) return;
    if (order && nextPage !== 'order') {
      setError('진행 중인 주문을 먼저 완료하거나 취소하세요.');
      return;
    }
    setError('');
    if (nextPage === 'order') setCompleted(false);
    setPage(nextPage);
  }

  async function handleLogout() {
    if (order) {
      setError('진행 중인 주문을 먼저 완료하거나 취소하세요.');
      return;
    }
    try {
      await api.logout();
      if (role === ROLE.POS) void kiosk.exitKiosk();
      setAccount(null);
      setCompleted(false);
      setPage('inventory');
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  // 메뉴 숨김과 별도로 화면 진입 권한도 확인합니다.
  const currentPage = canOpenPage(role, page) ? page : getDefaultPage(role);

  function renderPage() {
    switch (currentPage) {
      case 'inventory': return <Inventory key={role} canEdit={role === ROLE.USER && canEditInventory(role)} />;
      case 'participants': return <Participants key={role} canEdit={canEditParticipants(role)} />;
      case 'order': return <Order order={order} setOrder={setOrder} completed={completed} setCompleted={setCompleted} />;
      case 'history': return <OrderHistory />;
      case 'staff': return <Staff />;
      case 'display': return <PosScreen fullscreenNotice={kiosk.fullscreenNotice} />;
      case 'password': return <Password />;
      case 'fonts': return <FontSettings preferences={fontPreferences} />;
      case 'login': return <Login onLogin={handleLogin} />;
      default: return null;
    }
  }

  if (account === undefined) return <main className="login">불러오는 중…</main>;

  return (
    <AppLayout
      account={account}
      role={role}
      page={currentPage}
      onNavigate={navigate}
      onLogout={handleLogout}
      isKiosk={role === ROLE.POS && currentPage === 'display' && kiosk.isKiosk}
      onEnterKiosk={kiosk.enterKiosk}
      onKioskTap={kiosk.handleTap}
    >
      <Notice error={error} />
      {renderPage()}
    </AppLayout>
  );
}
