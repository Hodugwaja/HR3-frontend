import React from 'react';
import { getLightTrailStyles } from './lightTrailSettings.js';
import './light.css';

// 기체 없이, 멀리 지나가는 빛의 잔상만 그리는 배경 레이어입니다.
export default function LightTrailBackground({ trails, flight }) {
  const styles = getLightTrailStyles(trails, flight);

  return (
    <div className="light-trail-layer" aria-hidden="true">
      {styles.map((style, index) => (
        <span className="light-trail" style={style} key={index}>
          <span className="light-trail-glow" />
          <span className="light-trail-ink" />
        </span>
      ))}
    </div>
  );
}
