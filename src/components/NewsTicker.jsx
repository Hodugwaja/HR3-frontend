import React, { useLayoutEffect, useRef, useState } from 'react';
import entries from '../config/news.json';
import { pickNews } from '../domain/news.js';

export default function NewsTicker() {
  const viewport = useRef(null);
  const text = useRef(null);
  const [message, setMessage] = useState(() => ({ text: pickNews(entries), sequence: 0 }));
  // 각 문장이 오른쪽 밖에서 시작해 왼쪽 밖까지 이동한 뒤 다시 추첨합니다.
  useLayoutEffect(() => {
    const element = text.current;
    const width = viewport.current.clientWidth;
    const distance = width + element.scrollWidth;
    const duration = Math.max(3000, distance / 105 * 1000);
    const next = () => setMessage(previous => ({ text: pickNews(entries), sequence: previous.sequence + 1 }));
    // 구형 웹뷰용 CSS 애니메이션 대체 경로입니다.
    if (!element.animate) {
      element.style.setProperty('--ticker-start', `${width}px`);
      element.style.setProperty('--ticker-end', `-${element.scrollWidth}px`);
      element.style.animation = `hr-ticker-scroll ${duration}ms linear`;
      const timer = setTimeout(next, duration);
      return () => { clearTimeout(timer); element.style.animation = 'none'; };
    }
    const animation = element.animate([
      { transform: `translateX(${width}px)` },
      { transform: `translateX(-${element.scrollWidth}px)` },
    ], { duration, easing: 'linear' });
    animation.onfinish = next;
    return () => { animation.onfinish = null; animation.cancel(); };
  }, [message]);
  return <div className="news-ticker" ref={viewport} aria-label="부스 소식"><span key={message.sequence} ref={text}>{message.text}</span></div>;
}
