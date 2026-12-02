import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import PageHeader from '../common-hub/components/PageHeader';
import GallerySidebar from '../common-hub/components/GallerySidebar';
import { HubNavSlotProvider } from '../common-hub/components/HubNavSlot';
import { AzurMobileNav } from '../azur-hub/components/AzurNavigation';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const renderHub = (path: string, element: React.ReactNode) => render(
  <MemoryRouter initialEntries={[path]}>
    <HubNavSlotProvider>
      <Routes><Route path="/gallery/:gameId/*" element={element} /></Routes>
    </HubNavSlotProvider>
  </MemoryRouter>,
);

describe('hub menu inside the breadcrumb row', () => {
  it('draws the hub menu inside the page header row, after the game name', () => {
    renderHub('/gallery/hsr', <><PageHeader gameId="hsr" title="허브" /><main><GallerySidebar /></main></>);
    const menu = screen.getByRole('navigation', { name: '허브 메뉴' });
    const breadcrumb = screen.getByRole('navigation', { name: '현재 위치' });
    expect(menu.closest('main')).toBeNull();
    expect(breadcrumb.parentElement?.parentElement).toBe(menu.parentElement?.parentElement);
    // 메뉴가 현재 메뉴를 보여 주므로 경로는 게임 이름까지만 남긴다.
    expect(within(breadcrumb).getByRole('link', { name: '스타레일' })).toBeTruthy();
    expect(within(breadcrumb).queryByText('메인')).toBeNull();
    expect(within(menu).getByRole('button', { name: '홈' }).getAttribute('aria-current')).toBe('page');
  });

  it('works for hubs that use route links', () => {
    renderHub('/gallery/azur/kibo', <><PageHeader gameId="azur" title="키보 도감" /><main><AzurMobileNav /></main></>);
    const menu = screen.getByRole('navigation', { name: '아주르 프로밀리아 메뉴' });
    expect(menu.closest('main')).toBeNull();
    expect(within(menu).getByRole('link', { name: '키보 도감' }).getAttribute('aria-current')).toBe('page');
  });

  it('keeps the full breadcrumb on pages without a hub menu and is not pinned by default', () => {
    renderHub('/gallery/hsr/character/x', <PageHeader gameId="hsr" category="캐릭터" title="아케론" />);
    const breadcrumb = screen.getByRole('navigation', { name: '현재 위치' });
    expect(within(breadcrumb).getByText('아케론')).toBeTruthy();
    expect(within(breadcrumb).getByText('메인')).toBeTruthy();
    expect(screen.getByRole('button', { name: '상단 고정' }).getAttribute('aria-pressed')).toBe('false');
  });
});
