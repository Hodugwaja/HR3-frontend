import React, { useEffect, useState } from 'react';
import {
  COUNT_DURATION_MS, DEFAULT_PORTRAIT, portraitUrl, NUMBER_INTRO_MS,
  ROSTER_INTRO_MS, ROSTER_TRAVEL_MS, ROSTER_EXIT_MS,
} from './config';
import { getMemberColors, getRosterThemeStyle } from './rosterTheme';
import { getFlightSettings } from './flightSettings';
import LightTrailBackground from './LightTrailBackground';
import './roster.css';
import useRoster from './useRoster';
import { ROSTER_PHASE, scheduleRosterPhase } from './rosterSequence.js';

function CountUp({ target }) {
  const [number, setNumber] = useState(0);
  useEffect(() => {
    const value = Math.max(0, Math.trunc(Number.isFinite(Number(target)) ? Number(target) : 916));
    let frame;
    const start = performance.now();
    function animate(now) {
      const progress = Math.min((now - start) / COUNT_DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 3;
      setNumber(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return <span className="number-value">{number}</span>;
}

function Portrait({ member }) {
  const [source, setSource] = useState(portraitUrl(member.staffProfileImage && !member.staffProfileImage.includes('/') ? `profile/9_16/${member.staffProfileImage}` : member.staffProfileImage));
  function handleError() {
    if (source !== DEFAULT_PORTRAIT) setSource(DEFAULT_PORTRAIT);
  }
  return (
    <img
      className="roster-portrait"
      src={source}
      alt={`${member.staffName} 소개 이미지`}
      onError={handleError}
    />
  );
}

// 위치, 이동, 등장 효과를 서로 다른 레이어에 적용합니다.
export function RosterFrame({ member, phase }) {
  const flight = getFlightSettings(member.flight);
  const style = {
    ...getRosterThemeStyle(getMemberColors(member)),
    '--number-intro': `${NUMBER_INTRO_MS}ms`,
    '--roster-intro': `${ROSTER_INTRO_MS}ms`,
    '--roster-travel': `${ROSTER_TRAVEL_MS}ms`,
    '--roster-exit': `${ROSTER_EXIT_MS}ms`,
    '--roster-count': `${COUNT_DURATION_MS}ms`,
  };

  return (
    <article
      className="roster-card"
      data-flight-direction={flight.direction}
      aria-label={`${member.staffName} 참가자 소개`}
      style={style}
    >
      {/* 첫 장면: 큰 기수가 카운트업하고 빛나면서 사라집니다. */}
      {phase === ROSTER_PHASE.NUMBER && (
        <div className="number-intro" aria-label={`${member.staffBaseNumber ?? 916}기`}>
          <div className="number-intro-ink">
            <CountUp target={member.staffBaseNumber ?? 916} />
            <span className="number-unit">기</span>
          </div>
        </div>
      )}

      {/* 두 번째 장면: 등장과 이동은 동시에 시작합니다. */}
      {phase === ROSTER_PHASE.ROSTER && (
        <div className="roster-scene">
          <LightTrailBackground
            trails={member.trails}
            flight={flight}
          />
          <div className="roster-surname">
            <span className="roster-number">{member.staffBaseNumber ?? 916}기</span>
            <strong className="roster-name-ink">{member.staffLastName || ''}</strong>
          </div>
          <Portrait member={member} />
          <div className="roster-given-name">
            {member.staffFirstName && <span className="roster-name-ink">{member.staffName}</span>}
            <strong className="roster-name-ink">{member.staffFirstName || member.staffName}</strong>
          </div>
          <div className="roster-caption">{member.boothName || '부스명'}</div>
        </div>
      )}
    </article>
  );
}

// 장면이 실제로 마운트된 후부터 시간을 계산합니다.
// CSS 애니메이션 종료 이벤트나 visibility 변경에 의존하지 않습니다.
export function RosterCard({ member, onComplete }) {
  const [phase, setPhase] = useState(ROSTER_PHASE.NUMBER);

  useEffect(() => {
    function advancePhase() {
      if (phase === ROSTER_PHASE.NUMBER) {
        setPhase(ROSTER_PHASE.ROSTER);
        return;
      }

      onComplete();
    }

    return scheduleRosterPhase(phase, advancePhase);
  }, [phase, onComplete]);

  return <RosterFrame member={member} phase={phase} />;
}

export default function RosterDisplay() {
  const { member, cycle, error, isLoading, advance } = useRoster();
  return (
    <section className="roster-screen" aria-label="참가자 소개 전광판">
      {member ? (
        <RosterCard
          key={`${member.staffId}-${cycle}`}
          member={member}
          onComplete={advance}
        />
      ) : (
        <div className="pos-empty">
          <p>BOOTH ROSTER</p>
          <h1>{isLoading ? '참가자 소개 준비 중' : '대기 중'}</h1>
          <p>곧 참가자 소개가 시작됩니다.</p>
        </div>
      )}
      {error && <div className="roster-warning" role="status">명단 재연결 중 · {error}</div>}
    </section>
  );
}
