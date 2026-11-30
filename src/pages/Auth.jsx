import React, { useState } from 'react';
import { api } from '../api/client';
import { Notice } from '../components/common';

export function Login({ onLogin }) {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsBusy(true);
    setError('');
    try {
      onLogin(await api.login({ id, password }));
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={handleSubmit}>
      <h1>부스 운영 로그인</h1>
      <p className="muted">운영 계정으로 로그인하세요.</p>
      <label>아이디<input autoComplete="username" required value={id} onChange={event => setId(event.target.value)} /></label>
      <label>비밀번호<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      <Notice error={error} />
      <button disabled={isBusy}>로그인</button>
    </form>
  );
}

export function Password() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (next !== confirm) {
      setError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    setIsBusy(true);
    try {
      await api.password({ current, next });
      setMessage('비밀번호가 변경되었습니다.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (error) {
      setError(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={handleSubmit}>
      <h1>비밀번호 변경</h1>
      <label>현재 비밀번호<input required type="password" autoComplete="current-password" value={current} onChange={event => setCurrent(event.target.value)} /></label>
      <label>새 비밀번호<input required type="password" autoComplete="new-password" minLength={4} value={next} onChange={event => setNext(event.target.value)} /></label>
      <label>새 비밀번호 확인<input required type="password" autoComplete="new-password" value={confirm} onChange={event => setConfirm(event.target.value)} /></label>
      <Notice error={error} />
      <p role="status">{message}</p>
      <button disabled={isBusy}>변경하기</button>
    </form>
  );
}
