import SkillTabs from '../../common-hub/components/SkillTabs';
import React, { Suspense, lazy, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import * as htmlToImage from 'html-to-image';
import { Download, MessageSquareWarning, Share2 } from 'lucide-react';
import SEO from '../../common-hub/components/SEO';
import { azurCharacterDescription, azurCharacterTitle, isAzurCharacterIndexable } from '../../common-hub/utils/pageSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import CharacterDetailLayout from '../../common-hub/components/characterDetail/CharacterDetailLayout';
import { DetailHeading, DetailProfile, splitLabeledList } from '../../common-hub/components/characterDetail/DetailProfile';
import NotFound from '../../common-hub/pages/NotFound';
import { AzurTag, AZUR_DATA_NOTE } from '../components/AzurNavigation';
import { AzurAccentContext, AzurTermProvider, AzurText, parseAzurTerms } from '../components/AzurTermText';
import { emphasisTextColor } from '../../common-hub/utils/colorContrast';
import { AzurSkillLevelText, azurLevelData, formatAzurStat } from '../components/AzurSkillLevels';
import LevelStats from '../../common-hub/components/characterDetail/LevelStats';
import { azurElementAccent, azurElementIcon, azurJobIcon, azurPortrait, azurRarityIcon, azurSkillImage, findAzurCharacter, parsePositions, parseSkillBlocks, splitLines } from '../utils/azurData';
import { entityNameFromParam } from '../../common-hub/utils/entitySlug';
import { entityPath } from '../../common-hub/utils/entitySlug';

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

const IconBox: React.FC<{ src: string; label: string; accent: string }> = ({ src, label, accent }) => {
  const [failed, setFailed] = useState(false);
  return <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border bg-[light-dark(#e3ebf2,#0f1820)] md:h-20 md:w-20" style={{ borderColor: `color-mix(in srgb, ${accent} 45%, transparent)` }}>
    {failed ? <span aria-hidden className="text-sm font-bold text-gray-400">{label.slice(0, 2)}</span>
      : <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" crossOrigin="anonymous" className="glyph-icon h-[78%] w-[78%] object-contain" onError={() => setFailed(true)} />}
  </span>;
};

/** 스킬 탭 안 작은 원형 아이콘. 이미지가 없으면 빈 원만 남긴다. */
const TabIcon: React.FC<{ src: string }> = ({ src }) => {
  const [failed, setFailed] = useState(false);
  return <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[light-dark(#e3ebf2,#0f1820)]">
    {!failed && <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" crossOrigin="anonymous" className="glyph-icon h-[80%] w-[80%] rounded-full object-contain" onError={() => setFailed(true)} />}
  </span>;
};

const CharacterDetailAzur: React.FC = () => {
  const { charName = '' } = useParams<{ charName: string }>();
  const character = findAzurCharacter(entityNameFromParam('azur', 'character', charName));
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [statIndex, setStatIndex] = useState(9);
  const cardRef = useRef<HTMLElement>(null);

  if (!character) return <NotFound />;
  const levels = azurLevelData(character.name);
  // 강조색은 메인 원소(첫째) 색: 물이면 파랑, 불이면 빨강(2026-12-03 사용자 요청). 보라 계열 글자는 본문색으로 바꾼다.
  const accent = azurElementAccent(character.elements);
  const accentText = emphasisTextColor(accent);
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
  const art = <div className="relative aspect-square overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-[light-dark(#dde7ef,#13202a)] to-brand-dark">
    {/* 대표 이미지는 가로로 넓은 전신 일러스트라 잘리지 않게 전체를 보여 준다. */}
    <HideOnError eager src={azurPortrait(character.name)} alt={`${character.name} 일러스트`} className="h-full w-full object-contain" />
  </div>;

  const heading = <DetailHeading
    accent={accent}
    label="아주르 프로밀리아 캐릭터"
    name={character.name}
    badges={ready ? [
      { label: '등급', value: character.rarity ? <><HideOnError src={azurRarityIcon(character.rarity)} alt="" className="h-4 w-auto" />{character.rarity}</> : '미입력' },
      { label: '전략 직업', value: character.job ? <AzurTag icon={azurJobIcon(character.job)} label={character.job} /> : '미입력' },
      { label: '원소', accent: true, value: character.elements.length ? <span className="inline-flex flex-wrap gap-x-3">{character.elements.map(element => <AzurTag key={element} icon={azurElementIcon(element)} label={element} />)}</span> : '미입력' },
    ] : []}
    actions={<>
      <button type="button" onClick={handleShare} aria-label="공유하기" title="공유하기" className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:text-white"><Share2 size={14} /></button>
      <button type="button" onClick={handleDownloadImage} aria-label="이미지 저장" title="이미지 저장" className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:text-white"><Download size={14} /></button>
    </>}
  >
    {notice && <p role="status" className="mt-3 text-sm font-semibold text-sky-200">{notice}</p>}
    {!ready && <div className="mt-6 rounded-2xl border border-white/10 bg-brand-dark p-6">
      <p className="text-lg font-bold">아직 정리하지 않은 캐릭터입니다.</p>
      <p className="mt-2 text-base leading-relaxed text-gray-300">이름만 등록되어 있습니다. 스킬·직업·원소는 정리하는 대로 채웁니다. <Link to="/gallery/azur/characters" className="text-sky-300 underline">캐릭터 도감</Link>에서 정리된 캐릭터를 볼 수 있습니다.</p>
    </div>}
  </DetailHeading>;

  const profileContent = ready ? <DetailProfile
    facts={profile.map(([label, value]) => ({ label, value }))}
    tags={{ title: '전투 포지션', items: positions.map(position => ({ name: position.name, text: <AzurText text={position.text} /> })) }}
    intro={character.description ? splitLines(character.description).map((line, index) => <p key={index}>{line}</p>) : undefined}
    lists={[
      { title: '언어별 표기', items: splitLabeledList(character.names) },
      { title: '성우', items: splitLabeledList(character.voice) },
    ]}
  /> : null;

  const sections = ready ? {
    // 기본 능력치: 레벨 1·20·30·…·100 단계로 본다(2026-12-02 사용자 요청).
    ...(levels?.stats.length ? { stats: { content: <LevelStats
      accent={accent}
      levels={levels.statLevels}
      index={statIndex}
      onIndexChange={setStatIndex}
      rows={levels.stats.map(stat => ({ label: stat.name, value: formatAzurStat(stat.values[Math.min(statIndex, stat.values.length - 1)], stat.ratio) }))}
    /> } } : {}),
    // 스킬을 탭으로 하나씩 본다(모두 펼치기 가능). 레벨 자료가 있는 스킬은 레벨 1~12를 조절한다.
    // 탭마다 아이콘·분류·스킬 이름을 보여 줘 어떤 스킬이 있는지 한눈에 보이게 한다.
    skills: { content: <SkillTabs label="스킬" accent={accent} items={SKILLS.flatMap(({ key, label, image }) => {
      const blocks = parseSkillBlocks(character[key]);
      if (!blocks.length) return [];
      return [{ key, label: blocks[0].title, kind: label, icon: <TabIcon src={azurSkillImage(character.name, image)} />, content: <div className="rounded-2xl border border-white/10 bg-brand-dark p-5 md:p-8">
        <article className="flex flex-col gap-5 md:flex-row md:gap-8">
          <IconBox src={azurSkillImage(character.name, image)} label={label} accent={accent} />
          {levels?.skills[key] ? <div className="min-w-0 flex-1"><AzurSkillLevelText data={levels.skills[key]} label={label} accent={accent} /></div> : <div className="min-w-0 flex-1 space-y-5">{blocks.map((block, index) => <div key={index}>
            {index === 0 && <p className="text-sm font-bold" style={{ color: accentText }}>{label}</p>}
            <h3 className={`${index === 0 ? 'text-3xl' : 'text-xl'} mt-1 font-black leading-tight text-white`}>{block.title}</h3>
            <div className="mt-3 max-w-[80ch] space-y-2 text-base leading-relaxed text-gray-200 md:text-lg">{block.lines.map((line, lineIndex) => <p key={lineIndex}><AzurText text={line} /></p>)}</div>
          </div>)}</div>}
        </article>
      </div> }];
    })} /> },
    gallery: { content: <ul className="grid gap-4 md:grid-cols-2">{gallery.map(file => <li key={file} className="empty:hidden"><HideOnError src={azurSkillImage(character.name, file)} alt={`${character.name} ${file}`} className="w-full rounded-2xl border border-white/10 bg-brand-dark" /></li>)}</ul> },
    ...(terms.length ? { terms: { content: <dl className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-brand-dark">{terms.map(term => <div key={term.term} className="grid gap-1 px-5 py-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-5 sm:px-6"><dt className="text-base font-bold" style={{ color: accentText }}>{term.term}</dt><dd className="text-base leading-relaxed text-gray-200"><AzurText text={term.description} terms={false} /></dd></div>)}</dl> } } : {}),
  } : {};

  return <AzurAccentContext.Provider value={accentText}><AzurTermProvider terms={terms}><div className="min-h-[100dvh] bg-surface-sunken pb-24 text-white">
    <SEO title={azurCharacterTitle(character.name)} description={azurCharacterDescription(character)} url={`${entityPath('azur', 'character', character.name)}`} indexable={isAzurCharacterIndexable(character)} />
    <PageHeader gameId="azur" category="캐릭터 도감" categoryUrl="/gallery/azur/characters" title={character.name} />

    <div className="mx-auto max-w-[1600px] px-4 md:px-8">
      <CharacterDetailLayout accent={accent} art={art} heading={heading} profile={profileContent} sections={sections} heroRef={cardRef}>
        {ready && <div className="mt-6 space-y-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <button type="button" onClick={() => setIsFeedbackOpen(true)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase text-gray-400 transition hover:border-sky-400/50 hover:bg-white/10 hover:text-white">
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

  </div></AzurTermProvider></AzurAccentContext.Provider>;
};

export default CharacterDetailAzur;
