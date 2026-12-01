import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import DollDetailGF2 from '../gf2-hub/pages/DollDetail';

vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
vi.mock('../common-hub/components/CharacterReviewBoard', () => ({ default: () => null }));
afterEach(cleanup);

const navLabels = () => screen.queryAllByRole('button').map((b) => b.textContent ?? '').filter((t) => /^\d+ /.test(t));
const SUB = ['마인드 보강', '뉴럴 헬릭스', '결약 보상'];

describe('GF2 doll detail on the shared layout', () => {
  it('numbers the slots and keeps the doll systems inside skills', async () => {
    render(
      <MemoryRouter initialEntries={[`/gallery/gf2/character/${encodeURIComponent('그로자')}`]}>
        <Routes><Route path="/gallery/gf2/character/:charName" element={<DollDetailGF2 />} /></Routes>
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { level: 2, name: '스킬' });
    expect(navLabels()).toEqual(['1 프로필', '2 능력치', '3 스킬', '4 장비', '5 일러스트', '6 용어']);
    const skills = document.getElementById('skills')!;
    const subs = [...skills.querySelectorAll('h3')].map((h) => h.textContent ?? '').filter((t) => SUB.includes(t));
    expect(subs).toEqual(SUB);
    expect(document.getElementById('gear')!.textContent).toContain('리몰딩 코어');
    for (const old of ['mind', 'helix', 'bond', 'oath', 'skins']) expect(document.getElementById(old)).toBeNull();
  });
});
