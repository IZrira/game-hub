import SkillTabs from '../../common-hub/components/SkillTabs';
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SEO from '../../common-hub/components/SEO';
import { azurKiboDescription, azurKiboTitle, isAzurKiboIndexable } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import NotFound from '../../common-hub/pages/NotFound';
import { AzurShell, AzurTag } from '../components/AzurNavigation';
import {
  AZUR_KIBO, azurElementIcon, azurGenesPath, azurKiboImage, azurKiboPath, azurWorkIcon, fillKiboSkill, findAzurKibo,
  findAzurKiboById, formatKiboNo, loadAzurKiboDetails, loadAzurKiboGenes, splitLines,
} from '../utils/azurData';
import type { AzurKibo, AzurKiboDetails, AzurKiboGene, AzurKiboPlace, AzurKiboSkill } from '../types';
import { GeneGradeSwitch, KiboGeneChip, type GeneGrade } from '../components/KiboGeneChip';

const MIN_LEVEL = 1;
const MAX_LEVEL = 5;

/** 그림이 없거나 불러오지 못하면 같은 크기의 빈 틀을 남긴다. */
const KiboImage: React.FC<{ kibo: AzurKibo; kind: 'art' | 'card' | 'icon'; className: string; alt?: string }> = ({ kibo, kind, className, alt }) => {
  const [failed, setFailed] = useState(false);
  const available = kind === 'card' ? kibo.card : kibo.art;
  if (!available || failed) return <span aria-hidden="true" className="grid h-full w-full place-items-center text-sm font-bold text-gray-400">그림 없음</span>;
  return <img src={azurKiboImage(kind, kibo.id)} alt={alt ?? ''} loading="lazy" referrerPolicy="no-referrer" className={className} onError={() => setFailed(true)} />;
};

const Section: React.FC<{ id: string; title: string; note?: string; children: React.ReactNode }> = ({ id, title, note, children }) => (
  <section aria-labelledby={`${id}-h`}>
    <h2 id={`${id}-h`} className="flex flex-wrap items-baseline gap-x-3 text-2xl font-black">{title}{note && <span className="text-sm font-semibold text-gray-400">{note}</span>}</h2>
    <div className="mt-4">{children}</div>
  </section>
);

const SkillIcon: React.FC<{ skill: AzurKiboSkill; size: number }> = ({ skill, size }) => (
  <span className="grid shrink-0 place-items-center rounded-full" style={{ backgroundColor: skill.color, width: size, height: size }}>
    <img src={azurKiboImage('skill', skill.icon)} alt="" width={Math.round(size * 0.68)} height={Math.round(size * 0.68)} loading="lazy" referrerPolicy="no-referrer" className="object-contain" onError={event => { event.currentTarget.style.display = 'none'; }} />
  </span>
);

/** 스킬을 탭으로 하나씩 보여 준다(모두 펼치기 가능). */
const SkillList: React.FC<{ label: string; skills: AzurKiboSkill[]; level: number }> = ({ label, skills, level }) => (
  <SkillTabs label={label} items={skills.map((skill, index) => ({
    key: `${skill.kind}-${skill.name}-${index}`,
    label: skill.name,
    icon: <SkillIcon skill={skill} size={22} />,
    content: <div className="flex gap-3 rounded-2xl border border-white/10 bg-brand-dark p-4">
      <SkillIcon skill={skill} size={44} />
      <div className="min-w-0">
        <p className="text-xs font-bold text-sky-300">{skill.kind}</p>
        <h3 className="text-base font-black">{skill.name}</h3>
        <p className="mt-1 text-base leading-relaxed text-gray-200">{fillKiboSkill(skill.text, skill.levels?.[Math.min(level, skill.levels.length) - 1])}</p>
      </div>
    </div>,
  }))} />
);

const PlaceList: React.FC<{ places: AzurKiboPlace[]; showTime?: boolean }> = ({ places, showTime }) => (
  <ul className="divide-y divide-white/5 border-y border-white/5">{places.map(place => <li key={`${place.region}-${place.near}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-base">
    <span className="min-w-0 flex-1 text-gray-100"><span className="text-gray-400">{place.region} · </span>{place.near} 근처</span>
    <span className="tabular-nums text-gray-300">{place.count}곳</span>
    {showTime && <span className="text-sm text-gray-400">{place.day && place.night ? '낮 · 밤' : place.night ? '밤에만' : '낮에만'}</span>}
  </li>)}</ul>
);

const KiboDetailAzur: React.FC = () => {
  const { kiboNo = '' } = useParams<{ kiboNo: string }>();
  const kibo = findAzurKibo(kiboNo);
  const [details, setDetails] = useState<AzurKiboDetails | null>(null);
  const [genes, setGenes] = useState<Map<string, AzurKiboGene> | null>(null);
  const [grade, setGrade] = useState<GeneGrade>(2);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState(1);
  useEffect(() => {
    let alive = true;
    Promise.all([loadAzurKiboDetails(), loadAzurKiboGenes()]).then(([data, geneList]) => {
      if (!alive) return;
      setDetails(data);
      setGenes(new Map(geneList.map(gene => [gene.id, gene])));
    }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);
  if (!kibo) return <NotFound />;

  const index = AZUR_KIBO.indexOf(kibo);
  const prev = AZUR_KIBO[index - 1];
  const next = AZUR_KIBO[index + 1];
  const detail = details?.kibo[kibo.id];
  const habitat = kibo.bossOnly ? '우두머리로만 나옴' : kibo.habitats ? `${kibo.regions.join(', ')} · ${kibo.habitats}곳${kibo.nightOnly ? ' · 밤에만' : ''}` : '지도에 서식지 없음';
  const facts: Array<[string, React.ReactNode]> = [
    ['원소', <span className="flex flex-wrap gap-x-4 gap-y-1">{kibo.elements.map(element => <AzurTag key={element} icon={azurElementIcon(element)} label={element} />)}</span>],
    ['전투 역할', kibo.role],
    ['계열', kibo.race.join(' · ')],
    ['크기', kibo.size],
    ['대전 성향', kibo.duel.join(' · ')],
    ['탈것', kibo.mount.length ? kibo.mount.join(' · ') : '불가'],
    ['하우징', kibo.works.length ? <span className="flex flex-wrap gap-x-4 gap-y-1">{kibo.works.map(work => <AzurTag key={work} icon={azurWorkIcon(work)} label={work} />)}</span> : '없음'],
    ['서식지', habitat],
    ['별빛 이름', kibo.starName],
    ['조사 보상', kibo.rewards.join(' · ')],
    ['획득', kibo.hint],
  ];
  const chain = (kibo.evolution?.chain || []).map(step => ({ ...step, kibo: findAzurKiboById(step.id) }));
  const geneGroups = detail ? ([
    ['선천 인자', '첫 칸에 둘 중 하나가 붙고 바꿀 수 없습니다.', detail.genes.innate],
    ['추천 인자', '', detail.genes.recommended],
    ['반짝 인자', '이 가운데 1개까지 붙고 바꿀 수 없습니다.', detail.genes.shiny],
  ] as const).filter(([, , ids]) => ids.length) : [];
  const mates = (detail?.mates || []).map(findAzurKiboById).filter((mate): mate is AzurKibo => Boolean(mate));

  return <div className="min-h-[100dvh] bg-surface-sunken text-white">
    <SEO title={azurKiboTitle(kibo.name)} description={azurKiboDescription(kibo)} url={azurKiboPath(kibo)} indexable={isAzurKiboIndexable(kibo)} />
    <PageHeader gameId="azur" category="키보 도감" categoryUrl="/gallery/azur/kibo" title={kibo.name} />
    <AzurShell>
      <div className="border-b border-white/5 pb-10">
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,340px)_1fr]">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[light-dark(#dde7ef,#13202a)] to-surface-sunken">
          {kibo.art && <img src={azurKiboImage('bg', kibo.id)} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover opacity-40" onError={event => { event.currentTarget.style.display = 'none'; }} />}
          <div className="relative h-full w-full p-6"><KiboImage key={kibo.id} kibo={kibo} kind="art" alt={kibo.name} className="h-full w-full object-contain" /></div>
        </div>

        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-bold tabular-nums text-sky-300">{formatKiboNo(kibo)}{kibo.special && <span className="text-amber-300">특이체</span>}</p>
          <h1 className="mt-1 text-3xl font-black md:text-4xl">{kibo.name}</h1>
          <p className="mt-4 max-w-[66ch] text-base leading-relaxed text-gray-200 md:text-lg">{kibo.description}</p>
        </div>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">{facts.filter(([, value]) => value).map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border border-white/10 bg-brand-dark px-3 py-2.5">
        <dt className="text-xs font-semibold text-gray-400">{label}</dt>
        <dd className="mt-0.5 break-keep text-base font-semibold text-gray-100">{value}</dd>
      </div>)}</dl>
      </div>

      {chain.length > 0 && <Section id="kibo-growth" title="진화" note={kibo.evolution!.group}>
        <ol className="flex flex-wrap items-stretch gap-3">{chain.map((step, stepIndex) => {
          const isCurrent = step.id === kibo.id;
          const body = <>
            <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[light-dark(#e3ebf2,#0f1820)] p-1.5">{step.kibo ? <KiboImage kibo={step.kibo} kind="card" className="h-full w-full object-contain" /> : null}</span>
            <span className="min-w-0">
              <span className="block text-xs font-bold text-sky-300">{step.kibo ? formatKiboNo(step.kibo) : ''}</span>
              <span className="mt-0.5 block text-base font-black">{step.kibo?.name ?? step.id}</span>
              {step.level != null && <span className="block text-sm text-gray-400">Lv.{step.level}에 진화</span>}
            </span>
          </>;
          return <li key={step.id} className="flex items-center gap-3">
            {stepIndex > 0 && <ChevronRight size={18} aria-hidden="true" className="text-gray-500" />}
            {step.kibo && !isCurrent
              ? <Link to={azurKiboPath(step.kibo)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-brand-dark p-2 pr-4 transition-colors hover:border-sky-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{body}</Link>
              : <span aria-current={isCurrent ? 'page' : undefined} className={`flex items-center gap-3 rounded-2xl border p-2 pr-4 ${isCurrent ? 'border-sky-400/50 bg-sky-400/10' : 'border-white/10 bg-brand-dark'}`}>{body}</span>}
          </li>;
        })}</ol>
      </Section>}

      {!detail ? <p className="text-base text-gray-400" role="status">{failed ? '스킬·인자 정보를 불러오지 못했습니다. 새로고침해 주세요.' : '스킬·인자 정보를 불러오는 중입니다.'}</p> : <>
        <Section id="kibo-field-skills" title="스킬" note="필드 전투">
          <div data-level-header className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="rounded-md bg-sky-400 px-2 py-0.5 text-sm font-black tabular-nums text-black">Lv.{level}</span>
            <div className="flex min-w-[12rem] max-w-sm flex-1 items-center gap-3">
              <span className="text-xs font-bold tabular-nums text-gray-400">{MIN_LEVEL}</span>
              <input type="range" min={MIN_LEVEL} max={MAX_LEVEL} step={1} value={level} onChange={event => setLevel(Number(event.target.value))} aria-label="스킬 레벨" className="range-slider w-full text-sky-300" />
              <span className="text-xs font-bold tabular-nums text-gray-400">{MAX_LEVEL}</span>
            </div>
          </div>
          <SkillList label="필드 전투 스킬" skills={detail.fieldSkills} level={level} />
        </Section>

        <Section id="kibo-duel-skills" title="스킬" note="키보 대전">
          <SkillList label="키보 대전 스킬" skills={detail.duelSkills} level={1} />
        </Section>

        {geneGroups.length > 0 && genes && <Section id="kibo-genes" title="인자">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <GeneGradeSwitch value={grade} onChange={setGrade} />
            <Link to={azurGenesPath} className="inline-flex min-h-11 items-center text-sm font-bold text-sky-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">인자 도감에서 모든 인자 보기</Link>
          </div>
          <div className="mt-5 space-y-6">{geneGroups.map(([label, note, ids]) => <div key={label}>
            <h3 className="text-lg font-black">{label}{note && <span className="ml-2 text-sm font-semibold text-gray-400">{note}</span>}</h3>
            <ul className="mt-4 grid gap-x-3 gap-y-4 md:grid-cols-2">{ids.map(id => genes.get(id)).filter((gene): gene is AzurKiboGene => Boolean(gene)).map(gene => <li key={gene.id}>
              <KiboGeneChip gene={gene} grade={grade} showKindTag={gene.kind === '선천'} />
            </li>)}</ul>
          </div>)}</div>
        </Section>}

        {(detail.work.length > 0 || detail.talents.length > 0) && <Section id="kibo-housing" title="하우징" note="집에 두면 하는 일">
          {detail.work.length > 0 && <ul className="flex flex-wrap gap-3">{detail.work.map(item => <li key={item.work} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-brand-dark px-4 py-3">
            <AzurTag icon={azurWorkIcon(item.work)} label={item.work} strong />
            <span className="text-sm text-gray-400">기본 점수 <span className="tabular-nums text-gray-200">{item.baseScore}</span></span>
          </li>)}</ul>}
          {detail.talents.length > 0 && <>
            <h3 className="mt-6 text-lg font-black">얻을 수 있는 재능{detail.talentNote && <span className="ml-2 text-sm font-semibold text-gray-400">{detail.talentNote}</span>}</h3>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">{detail.talents.map(talent => <li key={talent.name} className="rounded-2xl border border-white/10 bg-brand-dark p-4">
              <AzurTag icon={azurWorkIcon(talent.work)} label={talent.name} strong />
              <p className="mt-2 text-base leading-relaxed text-gray-200">{talent.text}</p>
              {talent.levels.length > 0 && <p className="mt-2 text-sm tabular-nums text-gray-400">{talent.levels.map((value, levelIndex) => `${levelIndex + 1}단계 ${value}`).join(' · ')}</p>}
            </li>)}</ul>
          </>}
        </Section>}

        {(detail.places.length > 0 || detail.bossPlaces.length > 0) && <Section id="kibo-places" title="서식지" note={detail.places.length ? `${kibo.habitats}곳` : undefined}>
          {detail.places.length > 0 && <PlaceList places={detail.places} showTime />}
          {detail.bossPlaces.length > 0 && <>
            <h3 className="mt-6 text-lg font-black">우두머리</h3>
            <div className="mt-3"><PlaceList places={detail.bossPlaces} /></div>
          </>}
          {mates.length > 0 && <>
            <h3 className="mt-6 text-lg font-black">함께 사는 키보</h3>
            <ul className="mt-3 flex flex-wrap gap-2">{mates.map(mate => <li key={mate.id}><Link to={azurKiboPath(mate)} className="inline-flex min-h-10 items-center rounded-full border border-white/10 px-4 text-sm font-bold text-gray-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{mate.name}</Link></li>)}</ul>
          </>}
        </Section>}
      </>}

      {kibo.names && <Section id="kibo-names" title="언어별 표기">
        <div className="space-y-1 text-base text-gray-100">{splitLines(kibo.names).map(line => <p key={line}>{line}</p>)}</div>
      </Section>}

      <nav aria-label="이전·다음 키보" className="flex flex-wrap justify-between gap-3 border-t border-white/5 pt-6">
        {prev ? <Link to={azurKiboPath(prev)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-bold text-gray-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"><ChevronLeft size={16} aria-hidden="true" />{formatKiboNo(prev)} {prev.name}</Link> : <span />}
        {next && <Link to={azurKiboPath(next)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-bold text-gray-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{formatKiboNo(next)} {next.name}<ChevronRight size={16} aria-hidden="true" /></Link>}
      </nav>
    </AzurShell>
  </div>;
};

export default KiboDetailAzur;
