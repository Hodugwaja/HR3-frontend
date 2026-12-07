import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useLoad } from '../hooks/useLoad';
import { Notice } from '../components/common';
import { eventStaffKey } from '../domain/eventStaff.js';
import { STAFF_STATUS_OPTIONS, limitText, profileColor, safeLink, brandLogoUrl } from '../domain/participantProfile.js';
import { portraitUrl, DEFAULT_PORTRAIT } from '../pos/config.js';

// SNS 로고의 흰 배경은 카드 색상과 자연스럽게 섞이도록 표시합니다.
const socialLogoStyle = {
  backgroundColor: 'transparent',
  mixBlendMode: 'multiply',
  flexShrink: 0,
};
const socialItemStyle = {
  flex: '0 0 auto',
  whiteSpace: 'nowrap',
};
const socialsStyle = {
  display: 'flex',
  flexDirection: 'row',
  flexWrap: 'nowrap',
  alignItems: 'center',
  gap: '0.65em',
  flexShrink: 0,
  overflowX: 'auto',
  overflowY: 'hidden',
};
const descriptionStyle = {
  fontSize: 'clamp(10px, 4.5cqw, 20px)',
  lineHeight: 1.35,
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
  flexShrink: 0,
};

function socialLabel(sns) {
  return sns.snsLink ?? sns.SNSLink;
}

function socialUrl(sns) {
  return safeLink(sns.snsFullLink ?? sns.SNSFullLink);
}

function SocialLink({ sns }) {
  const logo = brandLogoUrl(sns.snsFullname ?? sns.snsFullName ?? sns.SNSFullname, import.meta.env.VITE_BRANDFETCH_CLIENT_ID);
  const [failed, setFailed] = useState(false);
  const link = socialUrl(sns);
  const content = <>
    {logo && !failed ? (
      <img src={logo} alt="" style={socialLogoStyle} referrerPolicy="strict-origin-when-cross-origin" onError={() => setFailed(true)} />
    ) : <span aria-hidden="true">↗</span>}
    <span>{socialLabel(sns)}</span>
  </>;
  return link ? (
    <a className="participant-sns" style={socialItemStyle} href={link} target="_blank" rel="noopener noreferrer">{content}</a>
  ) : <div className="participant-sns" style={socialItemStyle}>{content}</div>;
}

function ParticipantCard({ participant }) {
  const [sns, setSns] = useState([]);
  const [snsError, setSnsError] = useState(false);
  const [imageError, setImageError] = useState(false);
  useEffect(() => {
    let active = true;
    api.participantSns(participant.staffId).then(rows => { if (active) setSns(rows.filter(row => row.snsShow !== false && row.snsShow !== 0).sort((a,b) => (a.snsNumber ?? 0) - (b.snsNumber ?? 0))); }).catch(() => { if (active) setSnsError(true); });
    return () => { active = false; };
  }, [participant.staffId]);
  // abcsans는 일반 SNS 항목 대신 소개 문구에 연결합니다.
  // 유효한 외부 링크가 없으면 기존 SNS 항목으로 유지합니다.
  const descriptionSns = sns.find(row =>
    String(socialLabel(row) ?? '').trim().toLowerCase() === 'abcsans' && socialUrl(row)
  );
  const descriptionLink = descriptionSns ? socialUrl(descriptionSns) : null;
  const description = String(participant.staffDescription ?? '');
  const visibleSns = sns.filter(row => row !== descriptionSns);

  const file = participant.staffProfileImage;
  const image = !imageError && file ? portraitUrl(file.includes('/') ? file : `profile/9_16/${file}`) : DEFAULT_PORTRAIT;
  const style = { '--personal': profileColor(participant.staffPersonalColor, '#6069d9'), '--secondary-color': profileColor(participant.staffSecondaryColor, '#aac4df') };
  return <article className="participant-card" style={style}>
    <img className="participant-portrait" src={image} alt={`${participant.staffName} 프로필`} onError={() => setImageError(true)} />
    <div className="participant-caption" style={{ justifyContent: 'safe flex-end' }}>
      <div className="participant-name"><h2>{participant.staffName}</h2><span>{participant.staffBaseNumber == null ? '기수 미등록' : `${participant.staffBaseNumber}기`}</span></div>
      <p className="participant-description" style={descriptionStyle}>
        {descriptionLink ? (
          <a href={descriptionLink} target="_blank" rel="noopener noreferrer" style={{ color: '#0048d9', textDecoration: 'underline' }}>
            {description.trim() ? description : 'abcsans'}
          </a>
        ) : description}
      </p>
      <div className="participant-detail"><b>대표작</b><span>{limitText(participant.staffMain) || '미등록'}</span></div>
      <div className="participant-detail"><b>현재위치</b><span>{limitText(participant.staffStatus) || '미등록'}</span></div>
      <div className="participant-socials" style={socialsStyle}>
        {visibleSns.map((row, i) => <SocialLink key={`${row.snsName ?? ''}-${i}`} sns={row} />)}
        {snsError && <small style={socialItemStyle}>SNS 조회 불가</small>}
      </div>
    </div>
  </article>;
}
function StatusEditor({ participant, onSave }) {
  const initial = participant.staffStatus ?? '';
  const [preset, setPreset] = useState(STAFF_STATUS_OPTIONS.slice(0, -1).includes(initial) ? initial : '기타');
  const [custom, setCustom] = useState(preset === '기타' ? initial : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const status = preset === '기타' ? custom : preset;
  async function save(event) {
    event.preventDefault();
    if (busy || !status.trim()) return;
    setBusy(true); setMessage('');
    try { await onSave(participant, status); setMessage('반영 완료'); } catch (error) { setMessage(error.message); } finally { setBusy(false); }
  }
  return <form className="staff-edit-row" onSubmit={save} style={{ '--personal': profileColor(participant.staffPersonalColor, '#6069d9') }}>
    <h2>{participant.staffName}({participant.staffBaseNumber ?? '미등록'}기)</h2>
    <select aria-label={`${participant.staffName} 상태 선택`} value={preset} disabled={busy} onChange={event => { setPreset(event.target.value); setMessage(''); }}>{STAFF_STATUS_OPTIONS.map(option => <option key={option}>{option}</option>)}</select>
    <input aria-label={`${participant.staffName} 현재 위치`} value={status} disabled={preset !== '기타' || busy} maxLength={15} onChange={event => setCustom(limitText(event.target.value))} required />
    <button disabled={busy || !status.trim()}>수정</button>{message && <small className="staff-edit-message" role="status">{message}</small>}
  </form>;
}
export default function Participants({ canEdit = false }) {
  const { data, setData, error } = useLoad(api.participants);
  const [editing, setEditing] = useState(false);
  const [savingCount, setSavingCount] = useState(0);
  const rail = useRef(null);
  async function saveStatus(participant, staffStatus) {
    setSavingCount(count => count + 1);
    try {
      await api.updateStaffStatus(participant.staffId, staffStatus);
      setData(previous => previous.map(row => eventStaffKey(row) === eventStaffKey(participant) ? { ...row, staffStatus } : row));
    } finally { setSavingCount(count => count - 1); }
  }
  function move(direction) { rail.current?.scrollBy({ left: direction * rail.current.clientWidth, behavior: 'smooth' }); }
  return <><div className="page-heading"><h1>참가자 현황{editing ? ' 수정' : ''}</h1>{canEdit && <button className="text-button" disabled={savingCount > 0} onClick={() => setEditing(!editing)}>{editing ? '수정 완료' : '참가자 현황 수정'}</button>}</div><Notice error={error} />{!data && !error && <p>불러오는 중…</p>}{data?.length === 0 && <p>등록된 참가자가 없습니다.</p>}
    {editing && canEdit ? <div className="staff-edit-list">{data?.map(participant => <StatusEditor key={eventStaffKey(participant)} participant={participant} onSave={saveStatus} />)}</div> : <div className="participant-carousel"><button className="carousel-arrow previous" onClick={() => move(-1)} aria-label="이전 참가자">‹</button><div ref={rail} className="participant-rail">{data?.map(participant => <ParticipantCard key={eventStaffKey(participant)} participant={participant} />)}</div><button className="carousel-arrow next" onClick={() => move(1)} aria-label="다음 참가자">›</button></div>}
  </>;
}
