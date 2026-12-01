import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import characters from '../ww-hub/data/generated/characters.json';

vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
vi.mock('../common-hub/components/CharacterReviewBoard', () => ({ default: () => null }));
vi.mock('../common-hub/components/SynergyDeck', () => ({ default: () => null }));
vi.mock('../ww-hub/components/WwEntityGraphSection', () => ({ default: () => null }));
vi.mock('../common-hub/hooks/useHasRecommendedParties', () => ({ useHasRecommendedParties: () => false }));

import CharacterDetail from '../ww-hub/pages/CharacterDetail';

const ID = '3bf95fae-3dc7-80c1-8d1e-faa7793ca6a4'; // 청초: 전투 역할·언어별 표기 있음

beforeEach(() => {
  // 런타임 JSON(public/assets/data/ww/characters)은 빌드 때 생성되어 저장소에 없으므로 추적되는 원본에서 돌려준다.
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const id = decodeURIComponent(url.split('/').pop()!.replace(/\.json$/, ''));
    return new Response(JSON.stringify((characters as Array<{ id: string }>).find((c) => c.id === id)), { status: 200 });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const navLabels = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((t) => /^\d+ /.test(t));

describe('WW character detail on the shared layout', () => {
  it('keeps skill input, skills and resonance chain in order inside skills', async () => {
    render(
      <MemoryRouter initialEntries={[`/gallery/ww/character/${ID}`]}>
        <Routes><Route path="/gallery/:gameId/character/:charName" element={<CharacterDetail />} /></Routes>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    const labels = navLabels();
    expect(labels.some((t) => t.endsWith('일러스트'))).toBe(true);
    expect(labels.map((t) => Number(t.split(' ')[0]))).toEqual(labels.map((_, i) => i + 1));
    const h3 = [...document.getElementById('skills')!.querySelectorAll('h3')].map((h) => h.textContent?.trim());
    const order = ['스킬 입력 가이드', '스킬 정보', '공명 체인'].map((title) => h3.indexOf(title));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const profile = document.getElementById('profile')!.textContent!;
    expect(profile).toContain('언어별 표기');
    expect(profile).toContain('전투 역할');
    expect(document.getElementById('resonance-chain')).toBeNull();
    // 슬라이더는 Notion「성장 스텟」에 있는 레벨(1~90, 9단계)만 오가고 빈 값(---)이 없다.
    const stats = document.getElementById('stats')!;
    expect(stats.querySelector('input[type="range"]')!.getAttribute('max')).toBe('8');
    expect(stats.textContent).toContain('Lv.90');
    expect(stats.textContent).not.toContain('---');
    // 용어 칸: 툴팁 사전 중 이 캐릭터 본문에 나온 용어만 모아 마지막 번호로 둔다.
    expect(labels.at(-1)).toMatch(/ 용어$/);
    expect(document.querySelectorAll('#terms dt').length).toBeGreaterThan(0);
  });

  it('requires a skill input guide for every character', () => {
    for (const c of characters as Array<{ name: string; skillInput?: { overview?: string; inputs?: unknown[] } }>) {
      expect(c.skillInput?.overview?.trim(), c.name).toBeTruthy();
      expect(c.skillInput?.inputs?.length ?? 0, c.name).toBeGreaterThan(0);
    }
  });

  it('shows 경연 fixed defense 0 as 0, not a blank', async () => {
    render(
      <MemoryRouter initialEntries={['/gallery/ww/character/3be95fae-3dc7-809a-848d-cf54b30c697b']}>
        <Routes><Route path="/gallery/:gameId/character/:charName" element={<CharacterDetail />} /></Routes>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    const stats = document.getElementById('stats')!.textContent!;
    expect(stats).not.toContain('---');
    expect(stats).toMatch(/기초 방어력\s*0/);
  });
});
