import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import GallerySidebar from '../common-hub/components/GallerySidebar';

afterEach(cleanup);

const renderAt = (path: string, gameId: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/gallery/:gameId/:menuSlug" element={<GallerySidebar activeMenu="캐릭터" />} /></Routes>
  </MemoryRouter>,
);

describe('hub menu as one horizontal row', () => {
  it('keeps every hub menu item in order inside one navigation row', () => {
    renderAt('/gallery/ww/characters', 'ww');
    const nav = screen.getByRole('navigation', { name: '허브 메뉴' });
    const labels = within(nav).getAllByRole('button').map(button => button.textContent);
    expect(labels.slice(0, 5)).toEqual(['홈', '캐릭터', '무기', '에코', '공략']);
    expect(labels).toContain('티어표');
    expect(labels).toContain('추천 파티 조합');
    expect(nav.querySelector('h2')).toBeNull();
  });

  it('marks the current menu for assistive tech', () => {
    renderAt('/gallery/ww/characters', 'ww');
    const current = screen.getByRole('button', { name: '캐릭터' });
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: '홈' }).getAttribute('aria-current')).toBeNull();
  });
});
