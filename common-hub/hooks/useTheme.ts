import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

/** 방문자가 고른 테마를 저장하는 키. index.html 첫 스크립트도 같은 키를 읽는다. */
export const THEME_STORAGE_KEY = 'rira-theme';
const THEME_EVENT = 'rira-theme-change';
const SYSTEM_QUERY = '(prefers-color-scheme: light)';

const readStored = (): Theme | null => {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
};

const systemTheme = (): Theme =>
  typeof window.matchMedia === 'function' && window.matchMedia(SYSTEM_QUERY).matches ? 'light' : 'dark';

/** 저장한 값이 있으면 그것을, 없으면 기기 설정을 따른다(2026-12-02 사용자 결정). */
export const resolveTheme = (): Theme => readStored() ?? systemTheme();

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (typeof window === 'undefined' ? 'dark' : resolveTheme()));

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // 머리글과 모바일 메뉴의 버튼이 같은 값을 보이도록 다른 버튼의 전환을 따라간다.
  useEffect(() => {
    const onThemeChange = (event: Event) => setTheme((event as CustomEvent<Theme>).detail);
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_EVENT, onThemeChange);
  }, []);

  // 직접 고르지 않은 방문자는 기기 설정이 바뀌면 따라간다.
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(SYSTEM_QUERY);
    const onChange = () => {
      if (!readStored()) setTheme(systemTheme());
    };
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // 저장이 막힌 브라우저에서도 이번 방문 동안은 바뀐다.
    }
    applyTheme(next);
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: next }));
  }, []);

  return { theme, toggle };
}
