import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import KiboAzur from '../azur-hub/pages/Kibo';
import KiboDetailAzur from '../azur-hub/pages/KiboDetail';
import { AZUR_KIBO, fillKiboSkill, findAzurKibo } from '../azur-hub/utils/azurData';
import details from '../azur-hub/data/kibo-details.json';

vi.mock('../common-hub/components/SEO', () => ({ default: () => null }));
vi.mock('../common-hub/components/PageHeader', () => ({ default: () => null }));
afterEach(cleanup);

const renderDetail = (slug: string) => render(
  <MemoryRouter initialEntries={[`/gallery/azur/kibo/${slug}`]}>
    <Routes><Route path="/gallery/azur/kibo/:kiboNo" element={<KiboDetailAzur />} /></Routes>
  </MemoryRouter>,
);

describe('Azur kibo dex data', () => {
  it('holds 215 kibo in dex order with unique slugs and details for each', () => {
    expect(AZUR_KIBO).toHaveLength(215);
    expect(AZUR_KIBO[0]).toMatchObject({ no: '001', slug: '1', name: '새싹 여우' });
    expect(new Set(AZUR_KIBO.map(kibo => kibo.slug)).size).toBe(215);
    for (const kibo of AZUR_KIBO) expect((details as { kibo: Record<string, unknown> }).kibo[kibo.id]).toBeTruthy();
    expect(findAzurKibo('11A')).toMatchObject({ no: '011A', name: '탕츄', special: true });
  });

  it('fills skill values for the chosen level', () => {
    expect(fillKiboSkill('피해 {0}, 치명 {1}', ['16.2%', '0.9%'])).toBe('피해 16.2%, 치명 0.9%');
    expect(fillKiboSkill('피해 229%')).toBe('피해 229%');
  });
});

describe('Azur kibo pages', () => {
  it('filters the list by element and role', () => {
    render(<MemoryRouter><KiboAzur /></MemoryRouter>);
    const cards = () => document.querySelectorAll('ul.grid > li').length;
    expect(cards()).toBe(215);
    fireEvent.click(within(screen.getByRole('group', { name: '원소' })).getByRole('button', { name: '얼음' }));
    expect(cards()).toBe(AZUR_KIBO.filter(kibo => kibo.elements.includes('얼음')).length);
    fireEvent.click(within(screen.getByRole('group', { name: '역할' })).getByRole('button', { name: '격파' }));
    expect(cards()).toBe(AZUR_KIBO.filter(kibo => kibo.elements.includes('얼음') && kibo.role === '격파').length);
  });

  it('shows skills by level, genes, housing and evolution for 새싹 여우', async () => {
    renderDetail('1');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('새싹 여우');
    expect(await screen.findByText(/최대 16\.2%에 해당하는 나무 속성 피해/)).toBeTruthy();
    fireEvent.change(screen.getByRole('slider', { name: '스킬 레벨' }), { target: { value: '5' } });
    expect(screen.getByText('Lv.5')).toBeTruthy();
    expect(screen.getByText(/최대 32\.4%에 해당하는 나무 속성 피해/)).toBeTruthy();
    expect(screen.getByText('분위기 메이커')).toBeTruthy();
    expect(screen.getByText('재배 선도자')).toBeTruthy();
    expect(screen.getByText('Lv.40에 진화')).toBeTruthy();
    const evolution = document.getElementById('kibo-growth-h')!.parentElement!;
    expect(within(evolution).getByRole('link', { name: /솜꼬리 여우/ }).getAttribute('href')).toBe('/gallery/azur/kibo/2');
  });

  it('opens a special kibo by its lettered number', () => {
    renderDetail('11a');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('탕츄');
    expect(screen.getByText('No.011A')).toBeTruthy();
  });
});
