import React, { useLayoutEffect, useRef } from 'react';
import entries from '../config/news.json';
import { pickNews } from '../domain/news.js';

// 이동 속도(px/s), 문장 사이 간격(px), 양쪽 페이드 폭(px)
const SPEED = 85;
const GAP = 64;
const FADE = 24;

export default function NewsTicker() {
  const viewport = useRef(null);
  const track = useRef(null);

  useLayoutEffect(() => {
    const container = viewport.current;
    const line = track.current;
    let frameId;
    let previousTime = null;
    let offset = 0;
    let disposed = false;

    // 기존 JSON의 weight에 따라 문장을 개별 추첨합니다.
    function appendMessage() {
      const item = document.createElement('span');
      item.textContent = pickNews(entries);
      // 기존 hr-design.css의 span 절대 위치 설정을 덮어씁니다.
      Object.assign(item.style, {
        position: 'static',
        margin: '0',
        flex: '0 0 auto',
        width: 'max-content',
        whiteSpace: 'nowrap',
        paddingRight: `${GAP}px`,
      });
      line.appendChild(item);
    }

    function fillTrack() {
      // 화면 오른쪽까지 미리 채워 문장 사이에 긴 공백이 없도록 합니다.
      for (let i = 0; i < 100 && line.scrollWidth - offset < container.clientWidth + GAP; i++) {
        appendMessage();
      }
    }

    function animate(time) {
      if (disposed) return;
      const delta = previousTime === null ? 0 : Math.min(time - previousTime, 50);
      previousTime = time;
      offset += SPEED * delta / 1000;

      fillTrack();
      // 완전히 지나간 문장만 제거하고 좌표를 보정해 끊김을 방지합니다.
      while (line.firstElementChild) {
        const width = line.firstElementChild.getBoundingClientRect().width;
        if (width <= 0 || offset < width) break;
        offset -= width;
        line.firstElementChild.remove();
      }
      fillTrack();
      line.style.transform = `translate3d(${-offset}px, -50%, 0)`;
      frameId = requestAnimationFrame(animate);
    }

    line.replaceChildren();
    appendMessage();
    fillTrack();
    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      line.replaceChildren();
    };
  }, []);

  const fade = `linear-gradient(to right, transparent, black ${FADE}px, black calc(100% - ${FADE}px), transparent)`;

  return (
    <div
      className="news-ticker"
      ref={viewport}
      aria-label="부스 소식"
      style={{ overflow: 'hidden', maskImage: fade, WebkitMaskImage: fade }}
    >
      <div
        ref={track}
        style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          display: 'flex',
          alignItems: 'center',
          width: 'max-content',
          whiteSpace: 'nowrap',
          transform: 'translate3d(0, -50%, 0)',
          willChange: 'transform',
        }}
      />
    </div>
  );
}