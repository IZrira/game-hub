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

describe('Azur kibo genes', () => {
  it('picks the grade value out of graded gene text', async () => {
    const { splitGeneText } = await import('../azur-hub/components/KiboGeneChip');
    const parts = splitGeneText('공격력 +⟦3 / 4.5 / 6⟧%, 치명 피해 +⟦8.3 / 12.5 / 16.6⟧%', 0);
    expect(parts.map(part => part.value).join('')).toBe('공격력 +3%, 치명 피해 +8.3%');
    expect(splitGeneText('공격력 +⟦3 / 4.5 / 6⟧%', 2).filter(part => part.strong).map(part => part.value)).toEqual(['6']);
    expect(splitGeneText('방어 관통 +17%', 2)).toEqual([{ value: '방어 관통 +17%', strong: false }]);
  });

  it('keeps 122 genes in four kinds, grades only on innate and normal genes', async () => {
    const { default: genes } = await import('../azur-hub/data/kibo-genes.json');
    const { AZUR_GENE_COUNT } = await import('../azur-hub/utils/azurData');
    expect(genes).toHaveLength(AZUR_GENE_COUNT);
    expect(new Set(genes.map(gene => gene.kind))).toEqual(new Set(['선천', '일반', '반짝', '디버프']));
    expect(genes.filter(gene => gene.graded).every(gene => gene.kind === '선천' || gene.kind === '일반')).toBe(true);
    for (const gene of genes) expect(gene.graded).toBe(gene.text.includes('⟦'));
  });

  it('switches gene grade on the kibo page', async () => {
    renderDetail('1');
    expect(await screen.findByText('분위기 메이커')).toBeTruthy();
    const genes = document.getElementById('kibo-genes-h')!.parentElement!;
    expect(genes.textContent).toContain('치명타율 +5% (10초 지속)');
    fireEvent.click(within(genes).getByRole('button', { name: '일반' }));
    expect(genes.textContent).toContain('치명타율 +3% (10초 지속)');
    expect(within(genes).getByRole('link', { name: /인자 도감/ }).getAttribute('href')).toBe('/gallery/azur/genes');
  });

  it('filters the gene dex by kind', async () => {
    const { default: GenesAzur } = await import('../azur-hub/pages/Genes');
    render(<MemoryRouter><GenesAzur /></MemoryRouter>);
    await screen.findByText('용감');
    const cards = () => document.querySelectorAll('ul.grid > li').length;
    expect(cards()).toBe(122);
    fireEvent.click(within(screen.getByRole('group', { name: '종류' })).getByRole('button', { name: '디버프' }));
    expect(cards()).toBe(12);
  });
});
