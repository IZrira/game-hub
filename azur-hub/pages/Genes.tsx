import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'react-router';
import SEO from '../../common-hub/components/SEO';
import { AZUR_TITLES, azurGenesDescription } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import { AzurShell } from '../components/AzurNavigation';
import { GeneGradeSwitch, KiboGeneChip, type GeneGrade } from '../components/KiboGeneChip';
import { AZUR_GENE_COUNT, azurGeneTypeIcon, azurKiboPath, findAzurKiboById, loadAzurKiboGenes } from '../utils/azurData';
import type { AzurKibo, AzurKiboGene } from '../types';

const KINDS = ['선천', '일반', '반짝', '디버프'] as const;
const FAMILIES = [
  { name: '피해 증가 계열', icon: 1 }, { name: '특수 효과 계열', icon: 2 }, { name: '생존 강화 계열', icon: 3 },
  { name: '자기 디버프 계열', icon: 4 }, { name: '대상 디버프 계열', icon: 5 },
] as const;
const ELEMENTS = ['불', '물', '얼음', '번개', '바람', '땅', '나무', '빛', '어둠'] as const;

const Chips: React.FC<{ label: string; options: readonly string[]; value: string; onChange: (value: string) => void; render?: (option: string) => React.ReactNode }> = ({ label, options, value, onChange, render }) => (
  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
    <span className="mr-1 text-sm font-bold text-gray-400">{label}</span>
    {['', ...options].map(option => <button key={option || 'all'} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${value === option ? 'border-sky-400 bg-sky-400 text-black' : 'border-white/10 text-gray-300 hover:text-white'}`}>{option ? (render ? render(option) : option) : '전체'}</button>)}
  </div>
);

const KiboLinks: React.FC<{ label: string; ids?: string[]; tone: string }> = ({ label, ids, tone }) => {
  const list = (ids || []).map(findAzurKiboById).filter((kibo): kibo is AzurKibo => Boolean(kibo));
  if (!list.length) return null;
  return <details className="mt-2 text-sm">
    <summary className="inline-flex min-h-9 cursor-pointer items-center font-bold" style={{ color: tone }}>{label} {list.length}마리</summary>
    <ul className="mt-1 flex flex-wrap gap-1.5">{list.map(kibo => <li key={kibo.id}><Link to={azurKiboPath(kibo)} className="inline-flex min-h-8 items-center rounded-full border border-white/15 bg-black/30 px-3 font-semibold text-gray-100 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{kibo.name}</Link></li>)}</ul>
  </details>;
};

const GenesAzur: React.FC = () => {
  const [genes, setGenes] = useState<AzurKiboGene[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('');
  const [family, setFamily] = useState('');
  const [element, setElement] = useState('');
  const [grade, setGrade] = useState<GeneGrade>(2);
  useEffect(() => {
    let alive = true;
    loadAzurKiboGenes().then(list => { if (alive) setGenes(list); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);
  const list = useMemo(() => {
    const query = search.trim();
    return (genes || []).filter(gene => (!query || gene.name.includes(query) || gene.text.includes(query) || (gene.fruit || '').includes(query))
      && (!kind || gene.kind === kind)
      && (!family || gene.family === family)
      && (!element || gene.element === element));
  }, [genes, search, kind, family, element]);

  return <div className="min-h-[100dvh] bg-[#0a0a0a] text-white">
    <SEO title={AZUR_TITLES.genes} description={azurGenesDescription(AZUR_GENE_COUNT)} url="/gallery/azur/genes" />
    <PageHeader gameId="azur" category="허브" categoryUrl="/gallery/azur" title="인자 도감" />
    <AzurShell>
      <div>
        <h1 className="text-3xl font-black">인자 도감</h1>
        <p className="mt-2 max-w-[66ch] text-base leading-relaxed text-gray-300">키보가 가질 수 있는 인자를 선천·일반·반짝·디버프로 나눠 모았습니다. 키보 한 마리는 인자를 8개까지 가질 수 있고, 반짝 인자는 1개까지만 붙습니다. 선천·일반 인자 가운데 등급이 나뉘는 인자는 일반·우수·희귀에 따라 수치가 다르니, 아래 등급 버튼으로 바꿔 비교해 보세요.</p>
        <label className="relative mt-6 block max-w-xl">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-4 text-gray-400" />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="인자 이름, 효과, 열매로 검색" aria-label="인자 이름, 효과, 열매로 검색" className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-11 pr-3 text-base text-white placeholder:text-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300" />
        </label>
        <div className="mt-4 space-y-2">
          <Chips label="종류" options={KINDS} value={kind} onChange={setKind} />
          <Chips label="계열" options={FAMILIES.map(item => item.name)} value={family} onChange={setFamily} render={option => <><img src={azurGeneTypeIcon(FAMILIES.find(item => item.name === option)!.icon)} alt="" width={18} height={18} loading="lazy" referrerPolicy="no-referrer" className="h-[18px] w-[18px] object-contain" />{option.replace(' 계열', '')}</>} />
          <Chips label="속성" options={ELEMENTS} value={element} onChange={setElement} />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3"><span className="text-sm font-bold text-gray-400">등급</span><GeneGradeSwitch value={grade} onChange={setGrade} /></div>

        {!genes ? <p className="mt-6 text-base text-gray-400" role="status">{failed ? '인자 정보를 불러오지 못했습니다. 새로고침해 주세요.' : '인자 정보를 불러오는 중입니다.'}</p> : <>
          <p className="mt-5 text-base font-bold text-gray-400" aria-live="polite"><span className="tabular-nums text-white">{list.length}</span>개</p>
          {list.length === 0 ? <p className="mt-6 rounded-xl border border-white/10 px-4 py-6 text-base text-gray-300">조건에 맞는 인자가 없습니다.</p>
            : <ul className="mt-5 grid gap-x-3 gap-y-5 md:grid-cols-2 xl:grid-cols-3">{list.map(gene => <li key={gene.id}>
              <KiboGeneChip gene={gene} grade={grade} showKindTag>
                <p className="mt-2 text-sm" style={{ color: gene.kind === '반짝' ? '#4b5563' : '#9ca3af' }}>{[gene.family, gene.graded ? '일반 / 우수 / 희귀' : '', gene.fruit ? `「${gene.fruit}」로도 얻음` : ''].filter(Boolean).join(' · ')}</p>
                <KiboLinks label="선천으로 가진 키보" ids={gene.innateKibo} tone={gene.kind === '반짝' ? '#6b21a8' : '#7dd3fc'} />
                <KiboLinks label="추천 인자인 키보" ids={gene.recommendedKibo} tone={gene.kind === '반짝' ? '#6b21a8' : '#7dd3fc'} />
              </KiboGeneChip>
            </li>)}</ul>}
        </>}
      </div>
    </AzurShell>
  </div>;
};

export default GenesAzur;
