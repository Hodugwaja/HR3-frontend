import React from 'react';
import { FONT_FIELDS, FONT_OPTIONS } from '../settings/fontSettings.js';

// 로스터의 실제 CSS 변수와 동일한 값을 사용하므로 변경 즉시 미리볼 수 있습니다.
export default function FontSettings({ preferences }) {
  const { settings, storageError, updateFont, resetFonts } = preferences;

  return (
    <section className="panel font-settings">
      <h1>폰트 설정</h1>
      <p className="muted">현재 브라우저에 자동 저장됩니다. 서버나 다른 기기의 설정은 변경되지 않습니다.</p>
      <div className="font-settings-grid">
        <div className="font-settings-controls">
          {FONT_FIELDS.map(field => (
            <label key={field.key}>
              {field.label}
              <select value={settings[field.key]} onChange={event => updateFont(field.key, event.target.value)}>
                {FONT_OPTIONS.map(font => (
                  <option key={font.id} value={font.id}>{font.label}</option>
                ))}
              </select>
            </label>
          ))}
          <button className="secondary" type="button" onClick={resetFonts}>기본 폰트로 복원</button>
          {storageError && <p role="alert">{storageError}</p>}
          <p className="muted">사용자 폰트는 public/fonts에 파일을 넣고 fonts.css에 등록하면 됩니다. 글꼴 파일이 없으면 시스템 기본 글꼴을 사용합니다.</p>
        </div>
        <div className="font-settings-preview" aria-label="폰트 미리보기">
          <div className="font-ui-preview">일반 UI · 재고 현황 · 16,000원</div>
          <div className="font-roster-preview">
            <strong className="font-preview-number">916</strong>
            <span className="font-preview-label">916기 · 성 이름</span>
            <strong className="font-preview-surname">Sung</strong>
            <strong className="font-preview-given">NAME</strong>
            <span className="font-preview-booth">휴머의 릴레이창작단</span>
          </div>
        </div>
      </div>
    </section>
  );
}
