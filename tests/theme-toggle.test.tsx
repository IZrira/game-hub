import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ThemeToggle from '../common-hub/components/ThemeToggle';
import { resolveTheme, THEME_STORAGE_KEY } from '../common-hub/hooks/useTheme';
import { adaptiveTextColor, contrastRatio, emphasisTextColor, isPurpleHue, readableOnLight } from '../common-hub/utils/colorContrast';

const setSystemLight = (light: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: light && query.includes('light'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
};

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('theme choice', () => {
  it('follows the device setting until the visitor picks one', () => {
    setSystemLight(true);
    expect(resolveTheme()).toBe('light');
    setSystemLight(false);
    expect(resolveTheme()).toBe('dark');
  });

  it('prefers the saved choice over the device setting', () => {
    setSystemLight(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(resolveTheme()).toBe('dark');
  });

  it('switches, saves the choice and keeps both buttons in step', () => {
    setSystemLight(false);
    render(<><ThemeToggle /><ThemeToggle /></>);
    expect(document.documentElement.dataset.theme).toBe('dark');
    const [first] = screen.getAllByRole('button', { name: '흰 배경으로 보기' });
    fireEvent.click(first);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getAllByRole('button', { name: '어두운 배경으로 보기' })).toHaveLength(2);
  });
});

describe('text colors for both themes', () => {
  it('darkens light accent colors until they read on the light surface', () => {
    const color = readableOnLight('#FFD600');
    expect(contrastRatio(color, '#e4e4ea')).toBeGreaterThanOrEqual(4.5);
  });

  it('gives a light-dark() pair and leaves non-hex values alone', () => {
    expect(adaptiveTextColor('#FF6B6B')).toMatch(/^light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)$/i);
    expect(adaptiveTextColor('var(--x)')).toBe('var(--x)');
  });
});

describe('hub highlight colors', () => {
  it('keeps each hub color but turns purple highlights into the body text color', () => {
    expect(isPurpleHue('#7E30E1')).toBe(true);
    expect(isPurpleHue('#b892ff')).toBe(true);
    expect(isPurpleHue('#EAB308')).toBe(false);
    expect(isPurpleHue('#00D287')).toBe(false);
    expect(emphasisTextColor('#7E30E1')).toBe('var(--color-white)');
    expect(emphasisTextColor('#EAB308')).toMatch(/^light-dark\(/);
  });
});
