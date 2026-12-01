import fs from 'node:fs';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

const parties = vi.hoisted(() => ({ has: true }));
vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
vi.mock('../common-hub/components/CharacterReviewBoard', () => ({ default: () => null }));
vi.mock('../common-hub/components/SynergyDeck', () => ({ default: () => null }));
vi.mock('../hsr-hub/components/HsrEntityGraphSection', () => ({ default: () => null }));
vi.mock('../common-hub/hooks/useHasRecommendedParties', () => ({ useHasRecommendedParties: () => parties.has }));

import CharacterDetail from '../hsr-hub/pages/CharacterDetail';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(fs.readFileSync(`public${url}`, 'utf8'), { status: 200 })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const renderChar = (id: string) => render(
  <MemoryRouter initialEntries={[`/gallery/hsr/character/${id}`]}>
    <Routes><Route path="/gallery/:gameId/character/:charName" element={<CharacterDetail />} /></Routes>
  </MemoryRouter>,
);
const navLabels = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((t) => /^\d+ /.test(t));

describe('HSR character detail on the shared layout', () => {
  it('numbers party and gallery after gear and keeps traces before eidolons', async () => {
    parties.has = true;
    renderChar('robin_summeretto');
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    const labels = navLabels();
    expect(labels.slice(0, 7)).toEqual(['1 프로필', '2 능력치', '3 육성', '4 스킬', '5 장비', '6 파티', '7 일러스트']);
    expect(document.querySelector('#gallery img')).toBeTruthy();
    const h3 = [...document.getElementById('skills')!.querySelectorAll('h3')].map((h) => h.textContent);
    expect(h3.indexOf('추가 능력 & 속성 보너스')).toBeGreaterThan(-1);
    expect(h3.indexOf('추가 능력 & 속성 보너스')).toBeLessThan(h3.indexOf('성혼'));
    expect(h3.indexOf('기억 정령')).toBeLessThan(h3.indexOf('추가 능력 & 속성 보너스'));
    expect(document.getElementById('overview')).toBeNull();
  });

  it('drops the party number without leaving a gap', async () => {
    parties.has = true;
    renderChar('pearl');
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    const withParty = navLabels();
    cleanup();
    parties.has = false;
    renderChar('pearl');
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    const without = navLabels();
    expect(without.some((t) => t.endsWith('파티'))).toBe(false);
    expect(without).toHaveLength(withParty.length - 1);
    expect(without.map((t) => Number(t.split(' ')[0]))).toEqual(without.map((_, i) => i + 1));
  });
});
