import React from 'react';

export function Notice({ error }) {
  if (!error) return null;
  return <p role="alert" className="error">{error}</p>;
}

export function Money({ value }) {
  return <>{Number(value).toLocaleString('ko-KR')}원</>;
}
