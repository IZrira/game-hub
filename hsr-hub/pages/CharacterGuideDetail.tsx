import React, { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { ChevronLeft, Info } from 'lucide-react';
import characterSummary from '../data/generated/character-summary.json';
import guideRuntimeManifest from '../data/generated/guide-runtime-manifest.json';
import type { HsrGuideRuntime } from '../utils/guideRuntime';
import SEO from '../../common-hub/components/SEO';
import PageHeader from '../../common-hub/components/PageHeader';
import { GuideLayout, GuideHero, GuideSummary, GuideVariantSelector } from '../../common-hub/components/guides/GuideLayout';
import { useTranslation } from 'react-i18next';
import { CDN_URL, getHsrCharacterArtUrl, safeEncodeURIComponent } from '../../common-hub/utils/assetManager';
import { getHsrGuideSeo } from '../../common-hub/utils/guideSeo.js';
import { sanitizePublicHsrGuideData } from '../../common-hub/utils/publicGuideLinks';
import { parseGuideOption, GuideBuildContent, GuideAnalysis, GuideViewTabs, GuideFooter } from '../../common-hub/components/guides/GuideContent';
import { galleryMenuPath } from '../../common-hub/utils/galleryMenu';
import { entityPath } from '../../common-hub/utils/entitySlug';

const BASE_IMAGE_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main/hsr images';
const CHARACTER_DB = characterSummary;

const normalizeName = (name: string) => {
  if (!name) return "";
  return name.replace(/\s+/g, '').replace(/[•·]/g, '').normalize('NFC');
};

const getMainImageUrl = (item: any) => {
  if (!item) return null;
  const typeMap: Record<string, string> = {
    '터널 유물': '유물',
    '차원 장신구': '차원 장신구',
    '광추': '광추'
  };
  const safeType = (typeMap[item.type] || item.type).normalize('NFC');
  const safeName = item.name.normalize('NFC');
  const url = `${BASE_IMAGE_URL}/${safeType}/${safeName}.webp`;
  return encodeURI(url);
};

const parseItemWithNote = (item: any, defaultRank: number) => {
  let rawName = typeof item === 'string' ? item : (item?.name || '');
  let rawNote = typeof item === 'object' ? item?.note : undefined;

  // If item string contains colon, e.g. "Name : Note"
  if ((rawName.includes(':') || rawName.includes('：')) && !rawNote) {
    const parts = rawName.split(/[:：]/);
    rawName = parts[0].trim();
    rawNote = parts.slice(1).join(':').trim();
  }

  let rank = defaultRank;
  let note = rawNote;
  if (rawNote) {
    const rankMatch = String(rawNote).match(/^(\d+)순위(?:\s*[:：]\s*(.*)|\s*\((.*)\)|\s*(.*))?$/);
    if (rankMatch) {
      rank = parseInt(rankMatch[1], 10);
      note = (rankMatch[2] ?? rankMatch[3] ?? rankMatch[4])?.trim() || '';
    }
  }
  if (note && note.startsWith('(') && note.endsWith(')')) {
    note = note.slice(1, -1).trim();
  }

  // Clean name by removing rank strings if any and fixing common typos
  const cleanName = rawName.replace(/\s*\d+순위.*$/, '').replace(/유성을\s*쫒는\s*괴도/g, '유성을 쫓는 괴도').trim();

  return {
    raw: item,
    alternatives: typeof item === 'object' ? item.alternatives as string[] | undefined : undefined,
    cleanName,
    rank,
    note: note && note.length > 0 ? note : undefined
  };
};

const getStatValueAndNote = (stat: string | { value: string; note: string } | undefined) => {
  if (!stat) return { value: '', note: undefined };
  if (typeof stat === 'object') {
    let val = stat.value || '';
    let nt = stat.note;
    if ((val.includes(':') || val.includes('：')) && !nt) {
      const parts = val.split(/[:：]/);
      val = parts[0].trim();
      nt = parts.slice(1).join(':').trim();
    }
    return { value: val, note: nt };
  }
  if (stat.includes(':') || stat.includes('：')) {
    const parts = stat.split(/[:：]/);
    return { value: parts[0].trim(), note: parts.slice(1).join(':').trim() };
  }
  return { value: stat, note: undefined };
};

const CharacterGuideContent: React.FC<{ data: HsrGuideRuntime }> = ({ data }) => {
  const HSR_CHARACTER_GUIDES = [data.guide];
  const { lightcones: LIGHTCONE_DB, relics: RELIC_DB, ornaments: ORNAMENT_DB, parties: HSR_PARTIES } = data;
  const { gameId, charName } = useParams<{ gameId: string; charName: string }>();
  const { t } = useTranslation();
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [activeGuideView, setActiveGuideView] = useState<'setup' | 'analysis'>('setup');

  // The parent keys this content by guide URL, so a new guide starts with
  // fresh state without a mount effect overwriting an early user selection.

  const resolvedKoName = useMemo(() => {
    if (!charName) return undefined;
    const searchName = normalizeName(charName);
    const found = CHARACTER_DB.find((c: any) => 
      c.id === charName || 
      normalizeName(c.folderName) === searchName || 
      normalizeName(t(c.name)) === searchName
    );
    return (found as any)?.folderName || (found as any)?.originalName || found?.name || charName;
  }, [charName, t]);

  const character = useMemo(() => {
    const searchName = normalizeName(resolvedKoName || "");
    return CHARACTER_DB.find((c: any) => 
      c.id === charName || 
      normalizeName(c.folderName) === searchName || 
      normalizeName(t(c.name)) === searchName
    );
  }, [charName, resolvedKoName, t]);

  const guide = useMemo(() => {
    if (!character) {
      const searchName = normalizeName(resolvedKoName || "");
      return sanitizePublicHsrGuideData(HSR_CHARACTER_GUIDES.find(g => normalizeName(g.characterName) === searchName));
    }
    const searchName = normalizeName(character.name || character.folderName || resolvedKoName || "");
    return sanitizePublicHsrGuideData(HSR_CHARACTER_GUIDES.find(g =>
      g.characterName === character.name ||
      g.characterName === character.folderName ||
      normalizeName(g.characterName) === searchName ||
      (character.id && normalizeName(g.characterName) === normalizeName(character.id))
    ));
  }, [character, resolvedKoName]);

  const currentVariant = useMemo(() => {
    if (!guide) return null;
    if (guide.variants && guide.variants.length > 0) {
      return guide.variants[selectedVariantIndex] || guide.variants[0];
    }
    return {
      name: "기본",
      bestRelics: guide.bestRelics,
      bestOrnaments: guide.bestOrnaments,
      bestLightCones: guide.bestLightCones,
      mainStats: guide.mainStats,
      subStats: guide.subStats,
      targetStats: guide.targetStats,
    };
  }, [guide, selectedVariantIndex]);

  const synergyCharacters = useMemo(() => {
    const searchName = normalizeName(resolvedKoName || "");
    const chars = new Map<string, any>();

    guide?.synergyCharacters?.forEach(member => {
      const normalizedMemberName = normalizeName(typeof member === 'string' ? member : member.name);
      const memberData = typeof member === 'string'
        ? { name: member, role: '추천 캐릭터' }
        : member;
      if (normalizedMemberName && normalizedMemberName !== searchName) {
        chars.set(normalizedMemberName, memberData);
      }
    });
    
    HSR_PARTIES.forEach(p => {
      if (p.members.some(m => normalizeName(m.name) === searchName)) {
        p.members.forEach(m => {
          if (normalizeName(m.name) !== searchName) {
            chars.set(normalizeName(m.name), m);
          }
          if (m.substitutes) {
            m.substitutes.forEach((sub: any) => {
              if (normalizeName(sub.name) !== searchName) {
                chars.set(normalizeName(sub.name), { ...sub, role: m.role });
              }
            });
          }
        });
      }
    });
    return Array.from(chars.values());
  }, [guide, resolvedKoName]);

  const lastUpdatedDate = guide ? (guide.lastUpdated || '2026-05-23') : '2026-05-23';
  const publishedAnalysis = guide?.analysis?.status === 'published' ? guide.analysis : undefined;

  const parsedLightCones = useMemo(() => {
    const list = (currentVariant?.bestLightCones || guide?.bestLightCones || []).slice(0, 5);
    return list.map((lc, idx) => parseItemWithNote(lc, idx + 1));
  }, [currentVariant, guide]);

  const parsedRelics = useMemo(() => {
    return (currentVariant?.bestRelics || []).map((r, idx) => parseItemWithNote(r, idx + 1));
  }, [currentVariant]);

  const parsedOrnaments = useMemo(() => {
    return (currentVariant?.bestOrnaments || []).map((o, idx) => parseItemWithNote(o, idx + 1));
  }, [currentVariant]);

  const parsedTargetStats = useMemo(() => {
    if (!currentVariant?.targetStats) return [];
    return currentVariant.targetStats.map((s: any) => {
      let label = s.label || '';
      let value = s.value || '';
      let note = s.note;

      if ((value.includes(':') || value.includes('：')) && !note) {
        const parts = value.split(/[:：]/);
        value = parts[0].trim();
        note = parts.slice(1).join(':').trim();
      } else if ((label.includes(':') || label.includes('：')) && !note) {
        const parts = label.split(/[:：]/);
        label = parts[0].trim();
        note = parts.slice(1).join(':').trim();
      }

      return { label, value, note, description: /사용\s*시|경우|참고|세팅|조건/.test(label) };
    });
  }, [currentVariant]);

  const faqData = useMemo(() => {
    if (!guide || !character) return [];
    
    const charNameKo = character.name;
    const questions = [];

    // 1. 추천 광추 FAQ
    if (guide.bestLightCones && guide.bestLightCones.length > 0) {
      const firstLcName = typeof guide.bestLightCones[0] === 'string' 
        ? guide.bestLightCones[0] 
        : (guide.bestLightCones[0] as any).name;
      questions.push({
        question: `${charNameKo}의 추천 광추 세팅은 무엇인가요?`,
        answer: `${charNameKo}에게 가장 추천하는 광추는 "${firstLcName}"입니다. 그 외에도 ${guide.bestLightCones.slice(1, 4).map(lc => typeof lc === 'string' ? lc : (lc as any).name).join(', ')} 등을 활용할 수 있습니다.`
      });
    }

    // 2. 추천 유물/장신구 FAQ
    if (guide.bestRelics && guide.bestRelics.length > 0) {
      const firstRelicName = typeof guide.bestRelics[0] === 'string' 
        ? guide.bestRelics[0] 
        : (guide.bestRelics[0] as any).name;
      const firstOrnamentName = guide.bestOrnaments && guide.bestOrnaments.length > 0
        ? (typeof guide.bestOrnaments[0] === 'string' ? guide.bestOrnaments[0] : (guide.bestOrnaments[0] as any).name)
        : null;
      
      let answerText = `${charNameKo}의 추천 터널 유물 세팅은 "${firstRelicName}" 4세트입니다.`;
      if (firstOrnamentName) {
        answerText += ` 차원 장신구는 "${firstOrnamentName}" 2세트를 추천합니다.`;
      }
      questions.push({
        question: `${charNameKo}의 추천 유물 및 차원 장신구 세팅은 어떻게 되나요?`,
        answer: answerText
      });
    }

    // 3. 주요 속성 및 추천 부옵션 FAQ
    if (guide.mainStats || guide.subStats) {
      let statText = `${charNameKo}의 주요 권장 주옵션은 몸통(${getStatValueAndNote(guide.mainStats?.body).value || '공격력/치명타'}), 신발(${getStatValueAndNote(guide.mainStats?.boots).value || '속도'}), 구체(${getStatValueAndNote(guide.mainStats?.sphere).value || '속성 피해'}), 매듭(${getStatValueAndNote(guide.mainStats?.rope).value || '에너지 회복/공격력'})입니다.`;
      if (guide.subStats && guide.subStats.length > 0) {
        statText += ` 추천하는 핵심 부옵션 우선순위는 ${guide.subStats.slice(0, 4).join(', ')} 순입니다.`;
      }
      questions.push({
        question: `${charNameKo}의 추천 주옵션 및 부옵션 우선순위는 무엇인가요?`,
        answer: statText
      });
    }

    // 4. 추천 시너지 FAQ
    if (synergyCharacters && synergyCharacters.length > 0) {
      const synergyNames = synergyCharacters.slice(0, 5).map(m => m.name);
      questions.push({
        question: `${charNameKo}와(과) 잘 어울리는 추천 시너지 캐릭터는 누구인가요?`,
        answer: `${charNameKo}와(과) 조합하기 좋은 대표적인 캐릭터로는 ${synergyNames.join(', ')} 등이 널리 권장됩니다.`
      });
    }

    return questions;
  }, [guide, character, synergyCharacters]);

  if (!guide || !character) {
    return (
      <div className="min-h-screen bg-surface-sunken flex flex-col items-center justify-center text-white p-8">
        <Info size={40} className="text-gray-300 mb-6" />
        <h2 className="text-2xl font-black mb-2">공략을 찾을 수 없습니다</h2>
        <p className="text-gray-300 mb-8">해당 캐릭터의 상세 공략 데이터가 아직 등록되지 않았습니다.</p>
        <Link to={`/gallery/${gameId}`} className="flex items-center gap-2 bg-brand-primary text-on-color px-8 py-3 rounded-xl font-black text-sm hover:scale-105 transition">
          <ChevronLeft size={16} /> 도감으로 돌아가기
        </Link>
      </div>
    );
  }

  const cdnFolderName = character.folderName.normalize('NFC');
  const heroImageUrl = `${BASE_IMAGE_URL}/캐릭터/${encodeURIComponent(cdnFolderName)}/${character.isTrailblazer ? 'art01-01.webp' : 'art01.webp'}`;

  const mainOptions = [
    ['몸통', currentVariant?.mainStats.body],
    ['신발', currentVariant?.mainStats.boots],
    ['차원 구체', currentVariant?.mainStats.sphere],
    ['연결 매듭', currentVariant?.mainStats.rope],
  ].map(([label, stat]) => {
    const parsed = getStatValueAndNote(stat);
    return { label: String(label), values: parseGuideOption(parsed.value, true), note: parsed.note };
  });
  const primaryEquipment = [{ id: '추천 광추', title: '추천 광추', items: parsedLightCones.map(item => {
    const entry = LIGHTCONE_DB.find(candidate => candidate.name === item.cleanName);
    const image = entry ? encodeURI(`${BASE_IMAGE_URL}/광추/${entry.path.normalize('NFC')}/${(entry.fileName || entry.folderName).normalize('NFC')}.webp`) : '';
    return { name: t(item.cleanName), rank: item.rank, note: item.note ? t(item.note) : undefined, image, to: `${entityPath(gameId, 'lightcone', item.cleanName)}` };
  }) }];
  const setEquipment = [
    { title: '터널 유물', items: parsedRelics.map(item => {
      const baseName = item.cleanName.replace(/\s*[24]세트/g, '').replace(/쫒/g, '쫓').trim();
      const entry = RELIC_DB.find(candidate => candidate.name === item.cleanName || candidate.name === baseName || normalizeName(candidate.name) === normalizeName(baseName));
      return { name: t(item.cleanName), rank: item.rank, note: item.note ? t(item.note) : undefined, image: getMainImageUrl(entry) || '', group: !entry && /2세트\s*\+/.test(item.cleanName), to: entry ? `${entityPath(gameId, 'relic', entry.name)}` : undefined };
    }) },
    { title: '차원 장신구', items: parsedOrnaments.map(item => {
      const baseName = item.cleanName.replace(/\s*[24]세트/g, '').trim();
      const entry = ORNAMENT_DB.find(candidate => candidate.name === item.cleanName || candidate.name === baseName || normalizeName(candidate.name) === normalizeName(baseName));
      const alternatives = item.alternatives?.map(name => {
        const alternative = ORNAMENT_DB.find(candidate => candidate.name === name);
        return { name: t(name), image: getMainImageUrl(alternative) || '', to: alternative ? `${entityPath(gameId, 'ornament', alternative.name)}` : undefined };
      });
      return { name: t(item.cleanName), rank: item.rank, note: item.note ? t(item.note) : undefined, image: getMainImageUrl(entry) || '', group: Boolean(alternatives?.length), alternatives, to: alternatives?.length ? undefined : `${entityPath(gameId, 'ornament', entry?.name || baseName)}` };
    }) },
  ];
  const memberOf = (member: { name: string; role?: string; description?: string }) => {
    const entry = CHARACTER_DB.find(candidate => normalizeName(t(candidate.name)) === normalizeName(t(member.name)) || normalizeName(candidate.folderName) === normalizeName(t(member.name)));
    return { name: t(member.name), image: entry ? getHsrCharacterArtUrl(entry.folderName, entry.isTrailblazer) : undefined, to: entry ? `${entityPath(gameId, 'character', entry.id)}` : undefined, details: [member.role, member.description].filter(Boolean) as string[] };
  };
  const members = synergyCharacters.map(memberOf);

  // Analysis view: parties that include this character, every variant's base targets, item reasons and skill icons.
  const ownName = normalizeName(character.name);
  const analysisTeams = HSR_PARTIES
    .filter(party => party.members.some(member => normalizeName(member.name) === ownName))
    .map(party => ({ label: t(party.name), slots: party.members.map(member => [member, ...(member.substitutes || [])].map(memberOf)) }));
  const targetRows = (guide.variants?.length ? guide.variants : [{ name: '기본', targetStats: guide.targetStats }])
    .map(variant => ({ label: t(variant.name), stats: (variant.targetStats || []).filter(stat => !/사용\s*시|경우|참고|세팅|조건/.test(stat.label)).map(stat => ({ label: stat.label, value: `${getStatValueAndNote(stat.value).value}${stat.note ? ` (${t(stat.note)})` : ''}` })) }))
    .filter(row => row.stats.length > 0);
  const targetColumns = [...new Set(targetRows.flatMap(row => row.stats.map(stat => stat.label)))];
  const analysisTargets = targetColumns.length ? {
    columns: targetColumns.map(label => t(label)),
    rows: targetRows.map(row => ({ label: row.label, values: targetColumns.map(label => row.stats.filter(stat => stat.label === label).map(stat => stat.value).join(' / ') || '—') })),
  } : undefined;
  const analysisGear = publishedAnalysis?.gear?.map(item => {
    if (item.kind === 'lightcone') {
      const entry = LIGHTCONE_DB.find(candidate => candidate.name === item.name);
      return { ...item, image: entry ? encodeURI(`${BASE_IMAGE_URL}/광추/${entry.path.normalize('NFC')}/${(entry.fileName || entry.folderName).normalize('NFC')}.webp`) : undefined, to: `${entityPath(gameId, 'lightcone', item.name)}` };
    }
    const entry = (item.kind === 'relic' ? RELIC_DB : ORNAMENT_DB).find(candidate => candidate.name === item.name);
    return { ...item, image: getMainImageUrl(entry) || undefined, to: entry ? `/gallery/${gameId}/${item.kind}/${encodeURIComponent(entry.name)}` : undefined };
  });
  const guideSeo = getHsrGuideSeo({ name: character.name, hasParties: members.length > 0, hasAnalysis: Boolean(publishedAnalysis) });
  const SKILL_ICON_FILES: Record<string, string> = { '일반 공격': 'basic_atk_1', '전투 스킬': 'skill_1', '필살기': 'ultimate_1', '비술': 'technique_1' };
  const skillIconOf = (action: string) => SKILL_ICON_FILES[action]
    ? `${CDN_URL}/hsr%20images/skills/${safeEncodeURIComponent(character.folderName)}/${SKILL_ICON_FILES[action]}.webp`
    : undefined;

  return (
    <div className="min-h-screen bg-surface-sunken text-white">
      <SEO 
        title={guideSeo.title}
        description={guideSeo.description}
        image={heroImageUrl} 
        url={`${entityPath(gameId, 'character', character.id)}/guide`}
        gameCategory={t('붕괴: 스타레일')}
        itemType={t('세팅 가이드')}
        modifiedTime={lastUpdatedDate}
        faqData={faqData}
        breadcrumbData={[
          { name: t('홈'), url: '/' },
          { name: t('붕괴: 스타레일'), url: `/gallery/${gameId}` },
          { name: t('캐릭터'), url: galleryMenuPath(gameId, '캐릭터') },
          { name: t(character.name), url: `${entityPath(gameId, 'character', character.id)}` },
          { name: t('세팅 가이드'), url: `${entityPath(gameId, 'character', character.id)}/guide` }
        ]}
      />

      <PageHeader gameId={gameId} category={t('공략')} title={`${t(character.name)} 공략`} />
      <GuideLayout navigationKey={`${character.id}-${activeGuideView}-${selectedVariantIndex}`}>
        <GuideHero name={t(character.name)} image={heroImageUrl} backTo={`${entityPath(gameId, 'character', character.id)}`} version={guide.patchVersion} updatedAt={lastUpdatedDate} tags={[t(character.path), t(character.attribute)]} />
        <GuideViewTabs value={publishedAnalysis ? activeGuideView : 'setup'} onChange={setActiveGuideView} analysisAvailable={Boolean(publishedAnalysis)} />
        {(!publishedAnalysis || activeGuideView === 'setup') && <>
          {guide.variants && guide.variants.length > 1 && <GuideVariantSelector label={t('세팅 선택')} options={guide.variants.map((variant, index) => ({ label: t(variant.name), value: String(index) }))} value={String(selectedVariantIndex)} onChange={value => setSelectedVariantIndex(Number(value))} description={t('선택한 세팅의 광추, 유물, 옵션과 목표 수치가 함께 표시됩니다.')} />}
          <GuideSummary items={[
            { label: t('추천 광추'), value: parsedLightCones[0] ? t(parsedLightCones[0].cleanName) : '', image: primaryEquipment[0].items[0]?.image },
            { label: t('터널 유물'), value: parsedRelics[0] ? t(parsedRelics[0].cleanName) : '', image: setEquipment[0].items[0]?.image },
            { label: t('차원 장신구'), value: parsedOrnaments[0] ? t(parsedOrnaments[0].cleanName) : '', image: setEquipment[1].items[0]?.image },
            { label: t('주옵션'), value: mainOptions.flatMap(item => item.values.map(option => ({ label: `${t(item.label)}${option.rank ? ` · ${option.rank}순위` : ''}`, value: t(option.value) }))) },
          ]} />
          <GuideBuildContent primary={primaryEquipment} sets={setEquipment} setsId="추천 장비" options={mainOptions} subStats={currentVariant?.subStats || []} targets={[{ label: '목표 스탯', items: parsedTargetStats.filter(item => !item.description) }, { label: '조건별 세팅', items: parsedTargetStats.filter(item => item.description) }].filter(group => group.items.length > 0)} skills={((currentVariant && 'skillPriority' in currentVariant ? currentVariant.skillPriority : undefined) || guide.skillPriority || []).map(name => ({ name }))} members={members} setupNote={currentVariant?.note} />
        </>}
        {publishedAnalysis && activeGuideView === 'analysis' && <GuideAnalysis data={{ summary: publishedAnalysis.summary, metadata: [{ label: '역할', value: publishedAnalysis.role }, { label: '분석 기준', value: publishedAnalysis.standard }, { label: '검토', value: publishedAnalysis.reviewedAt }, { label: '작성·검수', value: publishedAnalysis.reviewer }], strengths: publishedAnalysis.strengths, weaknesses: publishedAnalysis.weaknesses, teamPrinciple: publishedAnalysis.teamPrinciple, overview: publishedAnalysis.gameplay.overview, rotation: publishedAnalysis.gameplay.rotation, tips: publishedAnalysis.gameplay.tips, teams: analysisTeams.length ? analysisTeams : undefined, gear: analysisGear, targets: analysisTargets, stepIcon: skillIconOf }} />}
        <GuideFooter updatedAt={`${lastUpdatedDate} (v${guide.patchVersion || '1.0'})`} message="게임 내 정보를 바탕으로 작성한 가이드입니다. 업데이트에 따라 내용이 달라질 수 있습니다." />
      </GuideLayout>
    </div>
  );
};
const CharacterGuideDetail: React.FC = () => {
  const { charName, gameId } = useParams<{ charName: string; gameId: string }>();
  const { t } = useTranslation();
  const character = CHARACTER_DB.find(candidate => candidate.id === charName
    || normalizeName(candidate.folderName) === normalizeName(charName || '')
    || normalizeName(t(candidate.name)) === normalizeName(charName || ''));
  const manifest = guideRuntimeManifest as Record<string, string>;
  const url = character ? manifest[character.id] : undefined;
  const [loaded, setLoaded] = useState<{ url: string; data: HsrGuideRuntime } | null>(null);
  const [failedUrl, setFailedUrl] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setFailedUrl(undefined);
    void fetch(url, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`Guide request failed: ${response.status}`);
        return response.json() as Promise<HsrGuideRuntime>;
      })
      .then(data => {
        if (!data.guide || !Array.isArray(data.lightcones) || !Array.isArray(data.parties)
          || !Array.isArray(data.relics) || !Array.isArray(data.ornaments)) throw new Error('Invalid guide data');
        if (!controller.signal.aborted) setLoaded({ url, data });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        console.error('Failed to load character guide:', error);
        setFailedUrl(url);
      });
    return () => controller.abort();
  }, [url, attempt]);

  if (!url) return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-8 text-white">
      <Info size={40} className="text-gray-300" />
      <h2 className="text-2xl font-black">공략을 찾을 수 없습니다</h2>
      <Link to={`/gallery/${gameId}`} className="text-white">도감으로 돌아가기</Link>
    </div>
  );
  if (loaded?.url === url) return <CharacterGuideContent key={url} data={loaded.data} />;
  if (failedUrl === url) return (
    <div role="alert" className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-8 text-white">
      <p>공략을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
      <button type="button" className="rounded-xl bg-brand-primary px-6 py-3" onClick={() => { setFailedUrl(undefined); setAttempt(value => value + 1); }}>다시 불러오기</button>
    </div>
  );
  return <div role="status" className="min-h-[70vh] flex items-center justify-center text-gray-400">공략을 불러오는 중입니다.</div>;
};

export default CharacterGuideDetail;
