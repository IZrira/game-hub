import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import CharacterDetailLayout from '../common-hub/components/characterDetail/CharacterDetailLayout';
import GameSwitcher, { currentGameId } from '../common-hub/components/GameSwitcher';

const setWide = (wide: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: wide && query.includes('1280'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sections = {
  stats: { content: <p>능력치 내용</p> },
  growth: { content: <p>육성 내용</p> },
  skills: { content: <p>스킬 내용</p> },
  gear: { content: <p>장비 내용</p> },
  gallery: { content: <p>일러스트 내용</p> },
  terms: { content: <p>용어 내용</p> },
};

const renderDetail = () => render(
  <MemoryRouter>
    <CharacterDetailLayout accent="#7E30E1" art={<div />} heading={<h1>이름</h1>} profile={<p>프로필</p>} sections={sections} />
  </MemoryRouter>,
);

const sectionOrder = (root: HTMLElement) => [...root.querySelectorAll('section[id]')].map(section => section.id);

describe('character detail two columns', () => {
  it('puts illustrations beside the skills and terms below them on wide screens, keeping number order', () => {
    setWide(true);
    const { container } = renderDetail();
    const side = container.querySelector('[data-detail-side]') as HTMLElement;
    expect(side).not.toBeNull();
    expect(sectionOrder(side)).toEqual(['gallery']);
    // 용어는 두 단 아래 본문 전체 폭에 둔다.
    const terms = container.querySelector('#terms') as HTMLElement;
    expect(side.parentElement?.contains(terms)).toBe(false);
    // 읽는 순서(DOM)가 번호 순서와 같다.
    expect(sectionOrder(container)).toEqual(['profile', 'stats', 'growth', 'skills', 'gear', 'gallery', 'terms']);
    expect(side.parentElement?.firstElementChild?.querySelector('#skills')).not.toBeNull();
    expect(side.parentElement?.firstElementChild?.querySelector('#stats')).toBeNull();
  });

  it('stacks every section in one column on narrow screens', () => {
    setWide(false);
    const { container } = renderDetail();
    expect(container.querySelector('[data-detail-side]')).toBeNull();
    expect(sectionOrder(container)).toEqual(['profile', 'stats', 'growth', 'skills', 'gear', 'gallery', 'terms']);
  });
});

describe('header game switcher', () => {
  it('reads the current game from the address', () => {
    expect(currentGameId('/gallery/ww/character/lily')).toBe('ww');
    expect(currentGameId('/gallery/azur')).toBe('azur');
    expect(currentGameId('/notices')).toBeNull();
    expect(currentGameId('/gallery/unknown')).toBeNull();
  });

  it('opens a list of the five hubs, marks the current one and closes on Escape', () => {
    render(<MemoryRouter initialEntries={['/gallery/nte/tierlist']}><GameSwitcher /></MemoryRouter>);
    const button = screen.getByRole('button', { name: '이환' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);
    const list = screen.getByRole('list', { name: '게임 허브' });
    const links = within(list).getAllByRole('link');
    expect(links.map(link => link.getAttribute('href'))).toEqual(['/gallery/hsr', '/gallery/ww', '/gallery/nte', '/gallery/aniimo', '/gallery/azur']);
    expect(within(list).getByRole('link', { name: '이환' }).getAttribute('aria-current')).toBe('page');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('list', { name: '게임 허브' })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});
