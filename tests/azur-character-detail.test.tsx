import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import CharacterDetailAzur from '../azur-hub/pages/CharacterDetail';
import { AZUR_ELEMENT_COLORS, azurElementAccent, findAzurCharacter, parsePositions } from '../azur-hub/utils/azurData';

vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
vi.mock('../common-hub/components/CharacterReviewBoard', () => ({ default: () => null }));
afterEach(cleanup);

const renderAt = (name: string) => render(
  <MemoryRouter initialEntries={[`/gallery/azur/character/${encodeURIComponent(name)}`]}>
    <Routes><Route path="/gallery/azur/character/:charName" element={<CharacterDetailAzur />} /></Routes>
  </MemoryRouter>,
);
const navLabels = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((t) => /^\d+ /.test(t));

describe('Azur character detail on the shared layout', () => {
  it('numbers profile, stats, skills, gallery and terms in order', () => {
    renderAt('아비');
    expect(navLabels()).toEqual(['1 프로필', '2 능력치', '3 스킬', '4 일러스트', '5 용어']);
    expect(document.getElementById('positions')).toBeNull();
    const profile = document.getElementById('profile')!;
    const positions = parsePositions(findAzurCharacter('아비')!.positions);
    expect(positions.length).toBeGreaterThan(0);
    for (const position of positions) expect(profile.textContent).toContain(position.name);
  });

  it('opens the full detail for a character filled on 2026-12-03 and starts skills at Lv.1', () => {
    renderAt('캐시벨');
    expect(navLabels()).toEqual(['1 프로필', '2 능력치', '3 스킬', '4 일러스트', '5 용어']);
    expect(screen.queryByText('아직 정리하지 않은 캐릭터입니다.')).toBeNull();
    expect(screen.getAllByText('Lv.1').length).toBeGreaterThan(0);
  });

  it('uses the main (first) element color as the accent', () => {
    expect(findAzurCharacter('아비')!.elements[0]).toBe('물');
    expect(azurElementAccent(findAzurCharacter('아비')!.elements)).toBe(AZUR_ELEMENT_COLORS['물']);
    expect(azurElementAccent(findAzurCharacter('테라라')!.elements)).toBe(AZUR_ELEMENT_COLORS['불']);
  });
});
