import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SEO from '../../common-hub/components/SEO';
import { azurKiboDescription, azurKiboTitle, isAzurKiboIndexable } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import NotFound from '../../common-hub/pages/NotFound';
import { AzurShell, AzurTag } from '../components/AzurNavigation';
import { AZUR_KIBO, azurElementIcon, azurKiboImage, azurKiboPath, findAzurKibo, parseKiboGrowth, splitLines } from '../utils/azurData';
import type { AzurKibo } from '../types';

const formatNo = (no: number) => `No.${String(no).padStart(3, '0')}`;

/** 그림이 없거나 불러오지 못하면 같은 크기의 빈 틀을 남긴다. */
const KiboImage: React.FC<{ kibo: AzurKibo; variant?: number; className: string; alt?: string }> = ({ kibo, variant = 0, className, alt }) => {
  const [failed, setFailed] = useState('');
  const file = kibo.variants[variant]?.file;
  if (!file || failed === file) return <span aria-hidden="true" className="grid h-full w-full place-items-center text-sm font-bold text-gray-400">그림 없음</span>;
  return <img src={azurKiboImage(file)} alt={alt ?? ''} loading="lazy" referrerPolicy="no-referrer" className={className} onError={() => setFailed(file)} />;
};

const KiboDetailAzur: React.FC = () => {
  const { kiboNo = '' } = useParams<{ kiboNo: string }>();
  const kibo = /^\d+$/.test(kiboNo) ? findAzurKibo(Number(kiboNo)) : undefined;
  const [variant, setVariant] = useState(0);
  useEffect(() => { setVariant(0); }, [kiboNo]);
  if (!kibo) return <NotFound />;

  const index = AZUR_KIBO.indexOf(kibo);
  const prev = AZUR_KIBO[index - 1];
  const next = AZUR_KIBO[index + 1];
  const growth = parseKiboGrowth(kibo.growth);
  const facts: Array<[string, React.ReactNode]> = [
    ['원소', kibo.elements.length ? <span className="flex flex-wrap gap-x-4 gap-y-1">{kibo.elements.map(element => <AzurTag key={element} icon={azurElementIcon(element)} label={element} />)}</span> : ''],
    ['유형', kibo.type],
    ['분류', kibo.classification],
    ['성장 단계', kibo.stage],
    ['신장·체형', [kibo.height ? `${kibo.height}cm` : '', kibo.size ? `${kibo.size}형` : ''].filter(Boolean).join(' · ')],
    ['농장 작업', kibo.farm.join(', ') || '없음'],
    ['탈것', kibo.mount.join(', ') || '불가'],
  ];
  const current = kibo.variants[variant] || kibo.variants[0];

  return <div className="min-h-[100dvh] bg-[#0a0a0a] text-white">
    <SEO title={azurKiboTitle(kibo.name)} description={azurKiboDescription(kibo)} url={azurKiboPath(kibo.no)} indexable={isAzurKiboIndexable(kibo)} />
    <PageHeader gameId="azur" category="키보 도감" categoryUrl="/gallery/azur/kibo" title={kibo.name} />
    <AzurShell>
      <div className="grid items-start gap-8 border-b border-white/5 pb-10 md:grid-cols-[minmax(0,340px)_1fr]">
        <div>
          <div className="aspect-square rounded-3xl border border-white/10 bg-gradient-to-b from-[#13202a] to-[#0d0d0d] p-6">
            <KiboImage key={current?.file} kibo={kibo} variant={variant} alt={current ? `${kibo.name} ${current.label}` : undefined} className="h-full w-full object-contain" />
          </div>
          {kibo.variants.length > 1 && <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`${kibo.name} 그림 선택`}>{kibo.variants.map((option, optionIndex) => <button key={option.file} type="button" aria-pressed={variant === optionIndex} onClick={() => setVariant(optionIndex)} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${variant === optionIndex ? 'border-sky-400 bg-sky-400 text-black' : 'border-white/10 text-gray-300 hover:text-white'}`}>{option.label}</button>)}</div>}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold tabular-nums text-sky-300">{formatNo(kibo.no)}</p>
          <h1 className="mt-1 text-3xl font-black md:text-4xl">{kibo.name}</h1>
          <dl className="mt-6 divide-y divide-white/5 border-y border-white/5">{facts.map(([label, value]) => <div key={label} className="flex gap-4 py-3 text-base">
            <dt className="w-24 shrink-0 font-semibold text-gray-400">{label}</dt>
            <dd className="min-w-0 text-gray-100">{value || <span className="text-gray-400">미공개</span>}</dd>
          </div>)}</dl>
          <p className="mt-6 max-w-[66ch] text-base leading-relaxed text-gray-200 md:text-lg">{kibo.description || <span className="text-gray-400">도감 설명은 아직 공개되지 않았습니다.</span>}</p>
        </div>
      </div>

      {kibo.names && <section aria-labelledby="kibo-names-h">
        <h2 id="kibo-names-h" className="text-2xl font-black">언어별 표기</h2>
        <div className="mt-4 space-y-1 text-base text-gray-100">{splitLines(kibo.names).map(line => <p key={line}>{line}</p>)}</div>
      </section>}

      {growth.length > 0 && <section aria-labelledby="kibo-growth-h">
        <h2 id="kibo-growth-h" className="text-2xl font-black">성장 경로</h2>
        <ol className="mt-4 flex flex-wrap items-stretch gap-3">{growth.map((step, stepIndex) => {
          const isCurrent = step.kibo?.no === kibo.no;
          const body = <>
            <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#0f1820] p-1.5">{step.kibo ? <KiboImage kibo={step.kibo} className="h-full w-full object-contain" /> : null}</span>
            <span className="min-w-0">
              <span className="block text-xs font-bold text-sky-300">{step.stage || '단계 미상'}</span>
              <span className="mt-0.5 block text-base font-black">{step.name}</span>
            </span>
          </>;
          return <li key={`${step.name}-${stepIndex}`} className="flex items-center gap-3">
            {stepIndex > 0 && <ChevronRight size={18} aria-hidden="true" className="text-gray-500" />}
            {step.kibo && !isCurrent
              ? <Link to={azurKiboPath(step.kibo.no)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#121212] p-2 pr-4 transition-colors hover:border-sky-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{body}</Link>
              : <span aria-current={isCurrent ? 'page' : undefined} className={`flex items-center gap-3 rounded-2xl border p-2 pr-4 ${isCurrent ? 'border-sky-400/50 bg-sky-400/10' : 'border-white/10 bg-[#121212]'}`}>{body}</span>}
          </li>;
        })}</ol>
      </section>}

      <p className="text-sm text-gray-400">스킬과 특성은 정리 중입니다.</p>

      <nav aria-label="이전·다음 키보" className="flex flex-wrap justify-between gap-3 border-t border-white/5 pt-6">
        {prev ? <Link to={azurKiboPath(prev.no)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-bold text-gray-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"><ChevronLeft size={16} aria-hidden="true" />{formatNo(prev.no)} {prev.name}</Link> : <span />}
        {next && <Link to={azurKiboPath(next.no)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-bold text-gray-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300">{formatNo(next.no)} {next.name}<ChevronRight size={16} aria-hidden="true" /></Link>}
      </nav>
    </AzurShell>
  </div>;
};

export default KiboDetailAzur;
