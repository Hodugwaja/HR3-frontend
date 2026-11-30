import React, { useState } from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice } from '../components/common';

const PARTICIPANT_STATUSES = ['대기', '진행 중', '완료'];

function ParticipantEditor({ participant, onSave }) {
  const [status, setStatus] = useState(participant.status);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      await onSave(participant.id, status);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="inline" onSubmit={handleSubmit}>
      <select aria-label={`${participant.name} 상태`} value={status} onChange={event => setStatus(event.target.value)}>
        {PARTICIPANT_STATUSES.map(option => <option key={option}>{option}</option>)}
      </select>
      <button disabled={isSaving}>저장</button>
    </form>
  );
}

export default function Participants({ canEdit = false }) {
  const { data: participants, setData: setParticipants, error, setError } = useLoad(api.participants);

  async function saveStatus(participantId, status) {
    if (!canEdit) return;
    try {
      const updatedParticipant = await api.participant(participantId, { status });
      setParticipants(previous => previous.map(participant => participant.id === participantId ? updatedParticipant : participant));
      setError('');
    } catch (error) {
      setError(error.message);
    }
  }

  return (
    <>
      <h1>{canEdit ? '참가자 현황 수정' : '참가자 현황'}</h1>
      <Notice error={error} />
      <section className="panel">
        {!participants && !error && <p>불러오는 중…</p>}
        {participants?.length === 0 && <p>등록된 참가자가 없습니다.</p>}
        {participants?.map(participant => (
          <article className="item" key={participant.id}>
            <div>
              <strong>{participant.name}</strong>
              <p className="muted">현재: {participant.status}</p>
            </div>
            {canEdit && <ParticipantEditor participant={participant} onSave={saveStatus} />}
          </article>
        ))}
      </section>
    </>
  );
}
