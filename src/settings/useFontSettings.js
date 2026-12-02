import { useEffect, useState } from 'react';
import { DEFAULT_FONTS, readFontSettings, saveFontSettings, getFontVariables, normalizeFontSettings } from './fontSettings.js';

export default function useFontSettings() {
  const [settings, setSettings] = useState(() => {
    try { return readFontSettings(window.localStorage); }
    catch { return { ...DEFAULT_FONTS }; }
  });
  const [storageError, setStorageError] = useState('');

  useEffect(() => {
    const root = document.documentElement;
    for (const [property, value] of Object.entries(getFontVariables(settings))) {
      root.style.setProperty(property, value);
    }
    try {
      saveFontSettings(settings, window.localStorage);
      setStorageError('');
    } catch {
      setStorageError('이 브라우저에서는 폰트 설정을 저장할 수 없습니다. 현재 화면에만 적용됩니다.');
    }
  }, [settings]);

  function updateFont(key, value) {
    setSettings(previous => normalizeFontSettings({ ...previous, [key]: value }));
  }

  function resetFonts() {
    setSettings({ ...DEFAULT_FONTS });
  }

  return { settings, storageError, updateFont, resetFonts };
}
