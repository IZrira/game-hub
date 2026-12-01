import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Link } from 'react-router';
import SEO from '../../common-hub/components/SEO';
import { AZUR_TITLES, azurKiboListDescription } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import { AzurShell, AzurTag } from '../components/AzurNavigation';
import { AZUR_ELEMENTS, AZUR_KIBO, AZUR_KIBO_ROLES, azurElementIcon, azurKiboImage, azurKiboPath, formatKiboNo } from '../utils/azurData';
import type { AzurKibo } from '../types';

const KIBO_ELEMENTS = AZUR_ELEMENTS.filter(element => AZUR_KIBO.some(kibo => kibo.elements.includes(element)));

const KiboCard: React.FC<{ kibo: AzurKibo }> = ({ kibo }) => {
  const [failed, setFailed] = useState(false);
  const file = kibo.card ? azurKiboImage('card', kibo.id) : '';
  return <li className="flex flex-col rounded-2xl border border-white/10 bg-[#121212] p-3 transition-colors hover:border-sky-400/40">
    <Link to={azurKiboPath(kibo)} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300">
      <div className="aspect-square rounded-xl bg-gradient-to-b from-[#13202a] to-[#0d0d0d] p-2">
        {file && !failed ? <img src={file} alt={kibo.name} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain" onError={() => setFailed(true)} />
          : <span className="grid h-full w-full place-items-center text-sm font-bold text-gray-400">그림 없음</span>}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs font-bold tabular-nums text-sky-300">{formatKiboNo(kibo)}{kibo.special && <span className="text-amber-300">특이체</span>}</p>
      <h2 className="mt-0.5 truncate text-base font-black" title={kibo.name}>{kibo.name}</h2>
      <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">{kibo.elements.map(element => <AzurTag key={element} icon={azurElementIcon(element)} label={element} />)}</p>
      <p className="mt-1 text-sm text-gray-400">{[kibo.role, kibo.mount.length ? '탈것' : ''].filter(Boolean).join(' · ')}</p>
    </Link>
  </li>;
};

const FilterChips: React.FC<{ label: string; options: readonly string[]; value: string; onChange: (value: string) => void }> = ({ label, options, value, onChange }) => (
  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
    <span className="mr-1 text-sm font-bold text-gray-400">{label}</span>
    {['', ...options].map(option => <button key={option || 'all'} type="button" aria-pressed={value === option} onClick={() => onChange(option)} className={`min-h-9 rounded-full border px-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${value === option ? 'border-sky-400 bg-sky-400 text-black' : 'border-white/10 text-gray-300 hover:text-white'}`}>{option || '전체'}</button>)}
  </div>
);

const KiboAzur: React.FC = () => {
  const [search, setSearch] = useState('');
  const [element, setElement] = useState('');
  const [role, setRole] = useState('');
  const list = useMemo(() => {
    const query = search.trim().toLowerCase().replace(/^no\.?/, '');
    return AZUR_KIBO.filter(kibo => (!query || kibo.name.toLowerCase().includes(query) || kibo.no.toLowerCase() === query.padStart(3, '0') || kibo.slug === query)
      && (!element || kibo.elements.includes(element))
      && (!role || kibo.role === role));
  }, [search, element, role]);
  return <div className="min-h-[100dvh] bg-[#0a0a0a] text-white">
    <SEO title={AZUR_TITLES.kibo} description={azurKiboListDescription(AZUR_KIBO.length)} url="/gallery/azur/kibo" />
    <PageHeader gameId="azur" category="허브" categoryUrl="/gallery/azur" title="키보 도감" />
    <AzurShell>
      <div>
        <h1 className="text-3xl font-black">키보 도감</h1>
        <p className="mt-2 max-w-[66ch] text-base leading-relaxed text-gray-300">게임 도감에 실린 키보 {AZUR_KIBO.length}종을 도감 번호 순서로 모았습니다. 번호 뒤에 A·B가 붙은 키보는 특이체입니다. 키보를 누르면 스킬, 인자, 하우징 재능, 진화와 서식지를 볼 수 있습니다.</p>
        <label className="relative mt-6 block max-w-xl">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-4 text-gray-400" />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="키보 이름이나 번호로 검색" aria-label="키보 이름이나 번호로 검색" className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-11 pr-3 text-base text-white placeholder:text-gray-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300" />
        </label>
        <div className="mt-4 space-y-2">
          <FilterChips label="원소" options={KIBO_ELEMENTS} value={element} onChange={setElement} />
          <FilterChips label="역할" options={AZUR_KIBO_ROLES} value={role} onChange={setRole} />
        </div>
        <p className="mt-5 text-base font-bold text-gray-400" aria-live="polite"><span className="tabular-nums text-white">{list.length}</span>종</p>
        {list.length === 0 ? <p className="mt-6 rounded-xl border border-white/10 px-4 py-6 text-base text-gray-300">검색 결과가 없습니다.</p>
          : <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">{list.map(kibo => <KiboCard key={kibo.id} kibo={kibo} />)}</ul>}
      </div>
    </AzurShell>
  </div>;
};

export default KiboAzur;
