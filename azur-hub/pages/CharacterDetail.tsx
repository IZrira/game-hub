import React, { Suspense, lazy, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import * as htmlToImage from 'html-to-image';
import { Download, MessageSquareWarning, Share2 } from 'lucide-react';
import SEO from '../../common-hub/components/SEO';
import { azurCharacterDescription, azurCharacterTitle, isAzurCharacterIndexable } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import CharacterDetailLayout from '../../common-hub/components/characterDetail/CharacterDetailLayout';
import NotFound from '../../common-hub/pages/NotFound';
import { AzurTag, AZUR_DATA_NOTE } from '../components/AzurNavigation';
import { AzurTermProvider, AzurText, parseAzurTerms } from '../components/AzurTermText';
import { AZUR_ACCENT, azurElementIcon, azurJobIcon, azurPortrait, azurRarityIcon, azurSkillImage, findAzurCharacter, parsePositions, parseSkillBlocks, splitLines } from '../utils/azurData';

const CharacterReviewBoard = lazy(() => import('../../common-hub/components/CharacterReviewBoard'));
const FeedbackReportModal = lazy(() => import('../../common-hub/components/FeedbackReportModal'));

const SKILLS = [
  { key: 'basicAttack', label: '기본 공격', image: '기본 공격' },
  { key: 'skill', label: '성명기', image: '성명기' },
  { key: 'ultimate', label: '성결기', image: '성결기' },
  { key: 'switchSkill', label: '성휴기', image: '성휴기' },
  { key: 'passive', label: '성사', image: '성사' },
] as const;


const HideOnError: React.FC<{ src: string; alt: string; className: string; eager?: boolean }> = ({ src, alt, className, eager }) => {
  const [failed, setFailed] = useState(false);
  // 첫 화면의 대표 이미지는 바로 받아야 빈 상자가 보이지 않는다.
  return failed ? null : <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} referrerPolicy="no-referrer" crossOrigin="anonymous" className={className} onError={() => setFailed(true)} />;
};

const IconBox: React.FC<{ src: string; label: string }> = ({ src, label }) => {
  const [failed, setFailed] = useState(false);
  return <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-sky-400/20 bg-[#0f1820] md:h-20 md:w-20">
    {failed ? <span aria-hidden className="text-sm font-bold text-gray-400">{label.slice(0, 2)}</span>
      : <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" crossOrigin="anonymous" className="h-[78%] w-[78%] object-contain" onError={() => setFailed(true)} />}
  </span>;
};

const CharacterDetailAzur: React.FC = () => {
  const { charName = '' } = useParams<{ charName: string }>();
  const character = findAzurCharacter(decodeURIComponent(charName));
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const cardRef = useRef<HTMLElement>(null);

  if (!character) return <NotFound />;
  // 스킬이 하나라도 있으면 상세를 연다. 직업·원소가 비어 있으면 그 칸만 「미입력」으로 둔다.
  const ready = Boolean(character.basicAttack || character.skill || character.ultimate || character.switchSkill || character.passive);
  const flash = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(''), 2500); };
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: `${character.name} | RIRA ARCHIVE`, text: `${character.name}의 스킬과 전투 포지션을 확인해 보세요.`, url }); } catch { /* 사용자가 취소 */ }
      return;
    }
    try { await navigator.clipboard.writeText(url); flash('링크를 복사했습니다.'); } catch { flash('링크를 복사하지 못했습니다.'); }
  };
  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await htmlToImage.toPng(cardRef.current, { quality: 0.95, backgroundColor: '#0a0a0a', cacheBust: true });
      const link = document.createElement('a');
      link.download = `${character.name}_RIRA_ARCHIVE.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('이미지 캡처 오류:', error);
      flash('이미지를 저장하지 못했습니다.');
    }
  };

  const positions = parsePositions(character.positions);
  const terms = parseAzurTerms(character.terms || '');
  const profile = [['종족', character.race], ['소속', character.affiliation], ['생일', character.birthday], ['키보 친구', character.kiboPartner], ['출시 버전', character.releaseVersion]].filter(([, value]) => value) as Array<[string, string]>;
  const gallery = [`${character.name} 남성`, `${character.name} 여성`, '일러스트 1', '일러스트 2', `${character.name} 섬네일`];
  const art = <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[#13202a] to-[#0f0f0f]">
    {/* 대표 이미지는 가로로 넓은 전신 일러스트라 잘리지 않게 전체를 보여 준다. */}
    <HideOnError eager src={azurPortrait(character.name)} alt={`${character.name} 일러스트`} className="h-full w-full object-contain" />
  </div>;

  const heading = <>
    <div className="flex items-start gap-3">
      <div className="min-w-0">
        <p className="text-sm text-gray-400">아주르 프로밀리아 캐릭터</p>
        <h1 className="mt-1 text-4xl font-black leading-tight tracking-tight text-white md:text-5xl">{character.name}</h1>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button type="button" onClick={handleShare} aria-label="공유하기" title="공유하기" className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:text-white"><Share2 size={14} /></button>
        <button type="button" onClick={handleDownloadImage} aria-label="이미지 저장" title="이미지 저장" className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:text-white"><Download size={14} /></button>
      </div>
    </div>
    {character.rarity && <HideOnError src={azurRarityIcon(character.rarity)} alt={character.rarity} className="mt-3 h-5 w-fit" />}
    {notice && <p role="status" className="mt-3 text-sm font-semibold text-sky-200">{notice}</p>}
    {!ready ? <div className="mt-6 rounded-2xl border border-white/10 bg-[#121212] p-6">
      <p className="text-lg font-bold">아직 정리하지 않은 캐릭터입니다.</p>
      <p className="mt-2 text-base leading-relaxed text-gray-300">이름만 등록되어 있습니다. 스킬·직업·원소는 정리하는 대로 채웁니다. <Link to="/gallery/azur/characters" className="text-sky-300 underline">캐릭터 도감</Link>에서 정리된 캐릭터를 볼 수 있습니다.</p>
    </div> : <dl className="mt-4 grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-white/10 bg-[#121212] px-4 py-3.5"><dt className="text-sm font-semibold text-gray-400">전략 직업</dt><dd className="mt-2">{character.job ? <AzurTag strong icon={azurJobIcon(character.job)} label={character.job} /> : <span className="text-base text-gray-400">미입력</span>}</dd></div>
      <div className="rounded-2xl border border-white/10 bg-[#121212] px-4 py-3.5"><dt className="text-sm font-semibold text-gray-400">원소</dt><dd className="mt-2 flex flex-wrap gap-x-4">{character.elements.length ? character.elements.map(element => <AzurTag key={element} strong icon={azurElementIcon(element)} label={element} />) : <span className="text-base text-gray-400">미입력</span>}</dd></div>
      <div className="rounded-2xl border border-white/10 bg-[#121212] px-4 py-3.5"><dt className="text-sm font-semibold text-gray-400">등급</dt><dd className="mt-2 text-base font-bold">{character.rarity || <span className="font-normal text-gray-400">미입력</span>}</dd></div>
    </dl>}
  </>;

  const profileContent = ready ? <div className="space-y-4">
    {profile.length > 0 && <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">{profile.map(([label, value]) => <div key={label} className="rounded-xl border border-white/10 bg-[#121212] px-3 py-2.5"><dt className="text-xs font-semibold text-gray-400">{label}</dt><dd className="mt-0.5 text-base text-gray-100">{value}</dd></div>)}</dl>}
    {(character.names || character.voice) && <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#121212] p-4 sm:grid-cols-2">
      {character.names && <div><p className="text-sm font-bold text-gray-400">언어별 표기</p><div className="mt-2 space-y-1 text-base text-gray-100">{splitLines(character.names).map(line => <p key={line}>{line}</p>)}</div></div>}
      {character.voice && <div><p className="text-sm font-bold text-gray-400">성우</p><div className="mt-2 space-y-1 text-base text-gray-100">{splitLines(character.voice).map(line => <p key={line}>{line}</p>)}</div></div>}
    </div>}
    <div>
      <p className="text-sm font-bold text-gray-400">전투 포지션</p>
      {positions.length ? <>
        <div className="mt-2 flex flex-wrap gap-2">{positions.map(position => <span key={position.name} className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-sm font-bold text-sky-200">{position.name}</span>)}</div>
        <ul className="mt-3 space-y-2">{positions.map(position => <li key={position.name} className="rounded-xl border border-white/10 bg-[#121212] px-4 py-3 text-base leading-relaxed text-gray-200"><span className="font-bold text-sky-200">{position.name}</span> · <AzurText text={position.text} /></li>)}</ul>
      </> : <p className="mt-2 text-base text-gray-300">전투 포지션 설명이 아직 공개되지 않았습니다.</p>}
    </div>
    {character.description && <div className="max-w-[72ch] space-y-2 text-base leading-relaxed text-gray-200">{splitLines(character.description).map((line, index) => <p key={index}>{line}</p>)}</div>}
  </div> : null;

  const sections = ready ? {
    skills: { content: <div className="space-y-4">{SKILLS.map(({ key, label, image }) => {
      const blocks = parseSkillBlocks(character[key]);
      if (!blocks.length) return null;
      return <div key={key} className="rounded-2xl border border-white/10 bg-[#121212] p-5 md:p-8">
        <article className="flex flex-col gap-5 md:flex-row md:gap-8">
          <IconBox src={azurSkillImage(character.name, image)} label={label} />
          <div className="min-w-0 flex-1 space-y-5">{blocks.map((block, index) => <div key={index}>
            {index === 0 && <p className="text-sm font-bold text-sky-300">{label}</p>}
            <h3 className={`${index === 0 ? 'text-3xl' : 'text-xl'} mt-1 font-black leading-tight text-white`}>{block.title}</h3>
            <div className="mt-3 max-w-[80ch] space-y-2 text-base leading-relaxed text-gray-200 md:text-lg">{block.lines.map((line, lineIndex) => <p key={lineIndex}><AzurText text={line} /></p>)}</div>
          </div>)}</div>
        </article>
      </div>;
    })}</div> },
    gallery: { content: <ul className="grid gap-4 md:grid-cols-2">{gallery.map(file => <li key={file} className="empty:hidden"><HideOnError src={azurSkillImage(character.name, file)} alt={`${character.name} ${file}`} className="w-full rounded-2xl border border-white/10 bg-[#121212]" /></li>)}</ul> },
    ...(terms.length ? { terms: { content: <dl className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-[#121212]">{terms.map(term => <div key={term.term} className="grid gap-1 px-5 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-5 sm:px-6"><dt className="text-base font-bold text-sky-200">{term.term}</dt><dd className="text-base leading-relaxed text-gray-200"><AzurText text={term.description} terms={false} /></dd></div>)}</dl> } } : {}),
  } : {};

  return <AzurTermProvider terms={terms}><div className="min-h-[100dvh] bg-[#0a0a0a] pb-24 text-white">
    <SEO title={azurCharacterTitle(character.name)} description={azurCharacterDescription(character)} url={`/gallery/azur/character/${character.name}`} indexable={isAzurCharacterIndexable(character)} />
    <PageHeader gameId="azur" category="캐릭터 도감" categoryUrl="/gallery/azur/characters" title={character.name} />

    <div className="mx-auto max-w-[1600px] px-4 md:px-8">
      <CharacterDetailLayout accent={AZUR_ACCENT} art={art} heading={heading} profile={profileContent} sections={sections} heroRef={cardRef}>
        {ready && <div className="mt-6 space-y-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <button type="button" onClick={() => setIsFeedbackOpen(true)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-widest text-gray-400 transition hover:border-sky-400/50 hover:bg-white/10 hover:text-white">
              <MessageSquareWarning size={14} />데이터 오류 제보
            </button>
          </div>

          <Suspense fallback={<div className="min-h-60" />}>
            <CharacterReviewBoard characterId={character.name} gameId="azur" />
          </Suspense>
        </div>}
      </CharacterDetailLayout>
      <p role="note" className="mt-6 text-sm text-gray-400">{AZUR_DATA_NOTE}</p>
    </div>

  </div></AzurTermProvider>;
};

export default CharacterDetailAzur;
