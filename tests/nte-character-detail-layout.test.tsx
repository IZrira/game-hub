import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (value: string) => value, i18n: { language: 'ko' } }) }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
vi.mock('../common-hub/components/ItemIcon', () => ({ default: () => null }));
vi.mock('../common-hub/components/CharacterReviewBoard', () => ({ default: () => null }));
vi.mock('../common-hub/components/FeedbackReportModal', () => ({ default: () => null }));
vi.mock('../common-hub/components/ItemDetailModal', () => ({ default: () => null }));
vi.mock('../common-hub/components/SynergyDeck', () => ({ default: () => null }));
vi.mock('../nte-hub/components/NteEntityGraphSection', () => ({ default: () => null }));
vi.mock('../common-hub/lib/supabase', () => ({ supabase: null }));
vi.mock('../common-hub/hooks/useHasRecommendedParties', () => ({ useHasRecommendedParties: () => true }));

import CharacterDetailNTE from '../nte-hub/pages/CharacterDetail';

afterEach(() => cleanup());

const navLabels = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((t) => /^\d+ /.test(t));

describe('NTE character detail on the shared layout', () => {
  it('puts the console layout after skills, awakenings and resonance', () => {
    render(
      <MemoryRouter initialEntries={[`/gallery/nte/character/${encodeURIComponent('나나리')}`]}>
        <Routes><Route path="/gallery/:gameId/character/:charName" element={<CharacterDetailNTE />} /></Routes>
      </MemoryRouter>,
    );
    const labels = navLabels();
    expect(labels.slice(0, 6)).toEqual(['1 프로필', '2 능력치', '3 육성', '4 스킬', '5 장비', '6 파티']);
    expect(labels.some((t) => t.endsWith('일러스트'))).toBe(true);
    expect(labels.map((t) => Number(t.split(' ')[0]))).toEqual(labels.map((_, i) => i + 1));
    const h3 = [...document.getElementById('skills')!.querySelectorAll('h3')].map((h) => h.textContent?.trim());
    const order = ['스킬 정보', '각성', '공명', '콘솔 배치'].map((title) => h3.indexOf(title));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(document.getElementById('console-layout')).toBeNull();
    expect(document.querySelectorAll('#gallery li').length).toBeGreaterThan(1);
  });
});
