import React from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice } from '../components/common';

const ROTATION_INTERVAL_MS = 5000;

export default function Staff() {
  const { data: staff, error } = useLoad(api.staff, ROTATION_INTERVAL_MS);

  return (
    <>
      <h1>스태프 현황</h1>
      <Notice error={error} />
      <section className="cards">
        {!staff && !error && <p>불러오는 중…</p>}
        {staff?.map(person => (
          <article className="panel" key={person.id}>
            <span className="tag">{person.task ? '업무 중' : '대기 중'}</span>
            <h2>{person.name}</h2>
            <p>{person.task || '등록된 업무 없음'}</p>
          </article>
        ))}
      </section>
    </>
  );
}
