import React from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice } from '../components/common';
import { eventStaffKey } from '../domain/eventStaff.js';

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
          <article className="panel" key={eventStaffKey(person)}>
            <span className="tag">{person.eventStaffStatus || '상태 미등록'}</span>
            <h2>{person.staffName}</h2>
            <p>{person.staffTask || '등록된 업무 없음'}</p>
          </article>
        ))}
      </section>
    </>
  );
}
