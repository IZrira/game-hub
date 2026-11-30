
import React, { Suspense, lazy, useState, useMemo, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { useHasRecommendedParties } from '../../common-hub/hooks/useHasRecommendedParties';
import { 
  Star, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck, 
  X,
  Package,
  Sparkles,
  MapPin,
  Info,
  RefreshCw,
  History,
  BookOpen,
  Share2,
  Download,
  Copy,
  CheckCircle2,
  Compass,
  Zap,
  Globe,
  Users,
  MessageSquareWarning
} from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { GLOBAL_SPECIAL_TERMS } from '../../hsr-hub/data/terms';
import HsrItemIcon from '../components/HsrItemIcon';
import InitialPrerenderFallback from '../../common-hub/components/InitialPrerenderFallback';
import SkillAndEidolonSection from '../components/SkillAndEidolonSection';
import SEO from '../../common-hub/components/SEO';
import { getHsrCharacterSeo } from '../../common-hub/utils/guideSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import DetailStickyNav from '../../common-hub/components/DetailStickyNav';
import characterSummary from '../data/generated/detail-character-summary.json';
import characterManifest from '../data/generated/character-runtime-manifest.json';
import guideManifest from '../data/generated/guide-runtime-manifest.json';
import { useHsrRuntime } from '../utils/useHsrRuntime';
import { getHsrCharacterId } from '../utils/characterRoute';
import { useTranslation } from 'react-i18next';
import { safeEncodeURIComponent } from '../../common-hub/utils/assetManager';
import { HsrCharacter } from '../types';
import StatRow from '../../common-hub/components/StatRow';
import { readableTextColor, textOn } from '../../common-hub/utils/colorContrast';

const ItemDetailModal = lazy(() => import('../../common-hub/components/ItemDetailModal'));
const CharacterReviewBoard = lazy(() => import('../../common-hub/components/CharacterReviewBoard'));
const FeedbackReportModal = lazy(() => import('../../common-hub/components/FeedbackReportModal'));
const HsrEntityGraphSection = lazy(() => import('../components/HsrEntityGraphSection'));
const SynergyDeck = lazy(() => import('../../common-hub/components/SynergyDeck'));

const DeferredSection: React.FC<{ children: React.ReactNode; minHeight?: number }> = ({ children, minHeight = 240 }) => {
  const targetRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const target = targetRef.current;
    if (!target || isReady) return;
    if (!('IntersectionObserver' in window)) {
      setIsReady(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsReady(true);
        observer.disconnect();
      }
    }, { rootMargin: '800px 0px' });

    observer.observe(target);
    return () => observer.disconnect();
  }, [isReady]);

  return (
    <div ref={targetRef} style={!isReady ? { minHeight } : undefined}>
      {isReady ? children : null}
    </div>
  );
};

const DeferredFallback = () => (
  <div className="flex min-h-48 items-center justify-center rounded-2xl border border-white/5 bg-white/[0.02]">
    <RefreshCw size={20} className="animate-spin text-brand-primary-text" />
  </div>
);

const LEVEL_STEPS = [1, 20, 30, 40, 50, 60, 70, 80];

const VERSION_UPDATES: Record<string, string> = {
  "1.0": "2023-04-26",
  "1.1": "2023-06-07",
  "1.2": "2023-07-19",
  "1.3": "2023-08-30",
  "1.4": "2023-10-11",
  "1.5": "2023-11-15",
  "1.6": "2023-12-27",
  "2.0": "2024-02-06",
  "2.1": "2024-03-27",
  "2.2": "2024-05-08",
  "2.3": "2024-06-19",
  "2.4": "2024-07-31",
  "2.5": "2024-09-10",
  "2.6": "2024-10-23",
  "2.7": "2024-12-04",
  "3.0": "2025-01-15",
  "3.1": "2025-03-05",
  "3.2": "2025-04-16",
  "3.3": "2025-05-28"
};

const Flag: React.FC<{ code: string }> = ({ code }) => (
  <img src={`https://flagcdn.com/w20/${code}.png`} alt={code} className="inline-block w-4 h-3 object-cover rounded-sm mr-1.5" />
);

interface CharacterRuntime { character: any; english?: any }

const CharacterDetail: React.FC = () => {
  const { charName } = useParams<{ charName: string }>();
  const { t, i18n } = useTranslation();
  // The URL segment can be the file name (trailblazer_preservation) rather than the data id.
  const resolvedId = getHsrCharacterId(charName);
  const selected = characterSummary.find(c => c.id === resolvedId || c.id === charName || c.name === charName || t(c.name) === charName);
  const url = selected ? (characterManifest as Record<string, string>)[selected.id] : undefined;
  const validate = React.useCallback((value: CharacterRuntime) => value?.character?.id === selected?.id, [selected?.id]);
  const { data, failed, retry } = useHsrRuntime<CharacterRuntime>(url, validate);
  const rawChar = useMemo(() => {
    if (!data) return undefined;
    const character = data.character;
    if (i18n.language !== 'en') return character;
    if (data.english) return data.english;
    return {
      ...character, originalName: character.name, name: t(character.name),
      path: character.path ? t(character.path) : undefined,
      attribute: character.attribute ? t(character.attribute) : undefined,
      materials_v2: {
        ascension: character.materials_v2?.ascension?.map((material: any) => ({ ...material, name: t(material.name) })) || [],
        traces: character.materials_v2?.traces?.map((material: any) => ({ ...material, name: t(material.name) })) || []
      }
    };
  }, [data, i18n.language, t]);
  if (!url) return <div className="p-20 text-center text-white font-black uppercase italic">{t('Character Registry Not Found')}</div>;
  if (failed) return <div className="p-20 text-center text-white"><button onClick={retry}>{t('다시 시도')}</button></div>;
  if (!rawChar) return <InitialPrerenderFallback><DeferredFallback /></InitialPrerenderFallback>;
  return <CharacterDetailContent key={selected.id} rawChar={rawChar} />;
};

const CharacterDetailContent: React.FC<{ rawChar: any }> = ({ rawChar }) => {
  const { gameId, charName } = useParams<{ gameId: string; charName: string }>();
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || 'ko';
  
  const CHARACTER_DB = useMemo(() => characterSummary.map(c => currentLang === 'en' ? { ...c, name: t(c.name), path: t(c.path), attribute: t(c.attribute) } : c), [currentLang, t]);
  const [isMetadataExpanded, setIsMetadataExpanded] = useState(true); // Default expanded
  const [isProfileExpanded, setIsProfileExpanded] = useState(true);   // Default expanded
  const [levelIdx, setLevelIdx] = useState(7);
  
  const [gender, setGender] = useState<'m' | 'f'>('f');
  
  const [tooltip, setTooltip] = useState<{ title?: string; text: string; x: number; y: number; pinned?: boolean } | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const characterCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleGlobalClick = () => {
      if (tooltip?.pinned) {
        setTooltip(null);
      }
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [tooltip]);


  // AS Mode State
  const [isASMode, setIsASMode] = useState(false);

  useEffect(() => {
    if (rawChar?.hasASBuff) {
      setIsASMode(true);
    } else {
      setIsASMode(false);
    }
  }, [rawChar]);

  // 연관 캐릭터 추천 (Internal Linking)
  const relatedCharacters = useMemo(() => {
    if (!rawChar) return [];
    return CHARACTER_DB.filter((c: any) => 
      c.id !== rawChar.id && 
      (c.path === rawChar.path || c.attribute === rawChar.attribute)
    ).slice(0, 4);
  }, [rawChar, CHARACTER_DB]);

  // Derived Character Data based on Mode
  const char = useMemo(() => {
    if (!rawChar) return null;
    if (isASMode && rawChar.asBuffData) {
      return {
        ...rawChar,
        skills: rawChar.asBuffData.skills || rawChar.skills,
        baseStats: rawChar.asBuffData.baseStats || rawChar.baseStats,
        additionalAbilities: rawChar.asBuffData.additionalAbilities || rawChar.additionalAbilities || rawChar.bonusAbilities,
        eidolons: rawChar.asBuffData.eidolons || rawChar.eidolons,
      };
    }
    return rawChar;
  }, [rawChar, isASMode]);

  const lastUpdatedDate = char ? (char.updatedAt || VERSION_UPDATES[char.releaseVersion || '1.0'] || '2026-05-23') : '2026-05-23';

  const theme = useMemo(() => {
    if (!char) return { primary: '#7E30E1', secondary: '#E26EE5', shadow: 'rgba(126, 48, 225, 0.4)' };
    const ELEMENT_THEMES: Record<string, { primary: string, secondary: string, shadow: string }> = {
      '얼음': { primary: '#A1D9FF', secondary: '#3D8CFF', shadow: 'rgba(161, 217, 255, 0.4)' },
      'Ice': { primary: '#A1D9FF', secondary: '#3D8CFF', shadow: 'rgba(161, 217, 255, 0.4)' },
      '번개': { primary: '#D2A1FF', secondary: '#9D4DFF', shadow: 'rgba(210, 161, 255, 0.4)' },
      'Lightning': { primary: '#D2A1FF', secondary: '#9D4DFF', shadow: 'rgba(210, 161, 255, 0.4)' },
      'Electro': { primary: '#D2A1FF', secondary: '#9D4DFF', shadow: 'rgba(210, 161, 255, 0.4)' },
      '물리': { primary: '#E5E5E5', secondary: '#A1A1A1', shadow: 'rgba(229, 229, 229, 0.4)' },
      'Physical': { primary: '#E5E5E5', secondary: '#A1A1A1', shadow: 'rgba(229, 229, 229, 0.4)' },
      '화염': { primary: '#FF8A8A', secondary: '#FF4D4D', shadow: 'rgba(255, 138, 138, 0.4)' },
      'Fire': { primary: '#FF8A8A', secondary: '#FF4D4D', shadow: 'rgba(255, 138, 138, 0.4)' },
      'Fusion': { primary: '#FF8A8A', secondary: '#FF4D4D', shadow: 'rgba(255, 138, 138, 0.4)' },
      '바람': { primary: '#80FFB3', secondary: '#00E676', shadow: 'rgba(128, 255, 179, 0.4)' },
      'Wind': { primary: '#80FFB3', secondary: '#00E676', shadow: 'rgba(128, 255, 179, 0.4)' },
      'Aero': { primary: '#80FFB3', secondary: '#00E676', shadow: 'rgba(128, 255, 179, 0.4)' },
      '양자': { primary: '#8080FF', secondary: '#651FFF', shadow: 'rgba(128, 128, 255, 0.4)' },
      'Quantum': { primary: '#8080FF', secondary: '#651FFF', shadow: 'rgba(128, 128, 255, 0.4)' },
      '허수': { primary: '#E6E600', secondary: '#FFD600', shadow: 'rgba(230, 214, 0, 0.4)' },
      'Imaginary': { primary: '#E6E600', secondary: '#FFD600', shadow: 'rgba(230, 214, 0, 0.4)' },
    };
    return ELEMENT_THEMES[char.attribute] || { primary: '#7E30E1', secondary: '#E26EE5', shadow: 'rgba(126, 48, 225, 0.4)' };
  }, [char]);

  const specialTerms = useMemo(() => {
    if (!char) return GLOBAL_SPECIAL_TERMS;
    const terms = { ...(char.specialTerms || {}), ...GLOBAL_SPECIAL_TERMS };
    
    // Parse Notion Glossary if available
    if (char.glossary) {
      const blocks = char.glossary.split(/\n\s*\n/);
      blocks.forEach((block: string) => {
        const lines = block.split('\n').filter(Boolean);
        if (lines.length > 0) {
          const rawName = lines[0].replace(/[*=「」]/g, '').trim();
          const desc = lines.slice(1).join('\n').trim();
          if (rawName && desc) {
            terms[rawName] = desc;
            terms[`「${rawName}」`] = desc;
          }
        }
      });
    }

    const allText = [
      char.briefInfo,
      ...(char.skills?.map((s: any) => s.description) || []),
      ...(char.eidolons?.map((e: any) => e.description) || []),
      ...(char.additionalAbilities?.map((a: any) => a.description) || []),
      ...(char.bonusAbilities?.map((a: any) => a.description) || [])
    ].join('\n');

    // Action Gauge Automation
    const gaugeRegex = /행동 게이지(?:가)?\s*\d+%?\s*증가/g;
    const gaugeMatches = allText.match(gaugeRegex);
    if (gaugeMatches) {
      gaugeMatches.forEach(match => {
        if (!terms[match]) {
          terms[match] = terms["행동 게이지 증가"] || "행동 게이지가 증가하여 행동 순서가 앞당겨진다.";
        }
      });
    }

    // Immediate Action Automation
    if (allText.includes("즉시 행동") && !terms["즉시 행동"]) {
        terms["즉시 행동"] = "행동 게이지가 100% 증가하여 즉시 턴을 획득한다.";
    }

    // Action Gauge Reduction Automation
    if (allText.includes("행동 게이지 감소") && !terms["행동 게이지 감소"]) {
        terms["행동 게이지 감소"] = "목표의 다음 행동 전 대기 간격을 연장한다.";
    }

    return terms;
  }, [char]);


  const hasParties = useHasRecommendedParties('hsr', char?.id || charName || '');
  if (!char) return <div className="p-20 text-center text-white font-black uppercase italic">{t('Character Registry Not Found')}</div>;

  // SkillAndEidolonSection numbers 성혼 07(또는 기억 정령 보유 시 08), EX 성혼이 있으면 그 다음 번호를
  // 하나 더 쓴다. 추천 파티 섹션은 그 바로 다음 번호를 이어받아야 "08"이 두 번 나오지 않는다.
  const hasServantSection = Boolean(char.skills?.some((s: any) => s.tag?.includes('기억 정령') || s.tag?.toLowerCase?.().includes('memokeeper')));
  const hsrSynergySectionNum = String((hasServantSection ? 8 : 7) + (char.exEidolon ? 2 : 1)).padStart(2, '0');

  const currentLevel = LEVEL_STEPS[levelIdx];

  const calculateStat = (statType: 'hp' | 'atk' | 'def'): string | number => {
    // 데이터의 스탯 키는 한국어이므로 번역하지 않은 이름으로 찾는다.
    const labelMap: Record<string, string> = { hp: '기초 HP', atk: '기초 공격력', def: '기초 방어력' };
    const label = labelMap[statType];
    const lvKey = `lv${currentLevel}` as keyof typeof char.baseStats;
    const lvData = char.baseStats?.[lvKey] as Record<string, number> | undefined;
    if (lvData && lvData[label]) return lvData[label];
    return '---';
  };

  const renderTextWithHighlights = (text: string) => {
    if (!text) return [];
    const noHtmlText = text.replace(/<[^>]*>/g, '');
    const processedText = noHtmlText.replace(/\{F#([^}]*)\}=?\{M#([^}]*)\}/g, (_, f, m) => gender === 'f' ? f : m);
    
    // Add protected terms that shouldn't be broken up (e.g., character names with numbers)
    const protectedTerms = ["Mar. 7th", "Mar. 7th (수렵)"]; 
    const sortedKeys = [...Object.keys(specialTerms), ...protectedTerms].sort((a, b) => b.length - a.length);
    
    // Construct regex
    const combinedRegex = new RegExp(`({icon:[^}]+}|\\*\\*[^*]+\\*\\*|==[^=]+==|${sortedKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|[+-]?\\d+(?:\\.\\d+)?%?)`, 'g');
    
    return processedText.split(combinedRegex).map((part, i) => {
      if (!part) return null;

      // 0. 아이콘 태그 매칭 ({icon:mouse_left})
      const iconMatch = part.match(/\{icon:([^}]+)\}/);
      if (iconMatch) {
        const iconName = iconMatch[1];
        return (
          <img 
            key={i} 
            src={`/assets/icons/${iconName}.png`} 
            className="inline-icon" 
            alt={iconName}
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        );
      }

      // Regex for recursively finding special terms
      const innerRegex = new RegExp(`(${sortedKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');

      // Markdown bold
      if (part.startsWith('**') && part.endsWith('**')) {
        const innerText = part.slice(2, -2);
        const cleanText = innerText.trim().replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
        const tooltipText = specialTerms[cleanText] || specialTerms[innerText] || specialTerms[`「${cleanText}」`];
        
        if (tooltipText) {
          return (
            <span key={i} className="font-black text-white inline-flex border-b border-dashed cursor-help active:scale-95 transition-transform" style={{ borderColor: 'rgba(255,255,255,0.5)' }}
              onClick={(e) => {
                e.stopPropagation();
                const r = e.currentTarget.getBoundingClientRect();
                setTooltip({ title: cleanText || innerText, text: tooltipText, x: r.left + r.width / 2, y: r.bottom, pinned: true });
              }}
              onMouseEnter={(e) => { 
                if (tooltip?.pinned) return;
                const r = e.currentTarget.getBoundingClientRect(); 
                setTooltip({ title: cleanText || innerText, text: tooltipText, x: r.left + r.width / 2, y: r.bottom, pinned: false }); 
              }}
              onMouseLeave={() => {
                if (!tooltip?.pinned) setTooltip(null);
              }}>{innerText}</span>
          );
        }
        
        const innerParts = innerText.split(innerRegex);
        return (
          <span key={i} className="font-black text-white">
            {innerParts.map((innerPart, j) => {
              const subClean = innerPart.replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
              const subTooltip = specialTerms[innerPart] || specialTerms[subClean] || specialTerms[`「${subClean}」`];
              if (subTooltip) {
                return (
                  <span key={j} className="inline-flex border-b border-dashed cursor-help font-black active:scale-95 transition-transform" style={{ borderColor: 'rgba(255,255,255,0.5)' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const r = e.currentTarget.getBoundingClientRect();
                      setTooltip({ title: subClean || innerPart, text: subTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: true });
                    }}
                    onMouseEnter={(e) => { 
                      if (tooltip?.pinned) return;
                      const r = e.currentTarget.getBoundingClientRect(); 
                      setTooltip({ title: subClean || innerPart, text: subTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: false }); 
                    }}
                    onMouseLeave={() => {
                      if (!tooltip?.pinned) setTooltip(null);
                    }}>{innerPart}</span>
                );
              }
              return innerPart;
            })}
          </span>
        );
      }

      // Markdown highlight
      if (part.startsWith('==') && part.endsWith('==')) {
        const innerText = part.slice(2, -2);
        const cleanText = innerText.trim().replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
        const tooltipText = specialTerms[cleanText] || specialTerms[innerText] || specialTerms[`「${cleanText}」`];
        
        if (tooltipText) {
          return (
            <span key={i} className="font-black inline-flex border-b border-dashed cursor-help active:scale-95 transition-transform" style={{ color: readableTextColor(theme.primary), borderColor: `${theme.primary}80` }}
              onClick={(e) => {
                e.stopPropagation();
                const r = e.currentTarget.getBoundingClientRect();
                setTooltip({ title: cleanText || innerText, text: tooltipText, x: r.left + r.width / 2, y: r.bottom, pinned: true });
              }}
              onMouseEnter={(e) => { 
                if (tooltip?.pinned) return;
                const r = e.currentTarget.getBoundingClientRect(); 
                setTooltip({ title: cleanText || innerText, text: tooltipText, x: r.left + r.width / 2, y: r.bottom, pinned: false }); 
              }}
              onMouseLeave={() => {
                if (!tooltip?.pinned) setTooltip(null);
              }}>{innerText}</span>
          );
        }
        
        const innerParts = innerText.split(innerRegex);
        return (
          <span key={i} className="font-black" style={{ color: readableTextColor(theme.primary) }}>
            {innerParts.map((innerPart, j) => {
              const subClean = innerPart.replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
              const subTooltip = specialTerms[innerPart] || specialTerms[subClean] || specialTerms[`「${subClean}」`];
              if (subTooltip) {
                return (
                  <span key={j} className="inline-flex border-b border-dashed cursor-help font-black active:scale-95 transition-transform" style={{ color: readableTextColor(theme.primary), borderColor: `${theme.primary}80` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      const r = e.currentTarget.getBoundingClientRect();
                      setTooltip({ title: subClean || innerPart, text: subTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: true });
                    }}
                    onMouseEnter={(e) => { 
                      if (tooltip?.pinned) return;
                      const r = e.currentTarget.getBoundingClientRect(); 
                      setTooltip({ title: subClean || innerPart, text: subTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: false }); 
                    }}
                    onMouseLeave={() => {
                      if (!tooltip?.pinned) setTooltip(null);
                    }}>{innerPart}</span>
                );
              }
              return innerPart;
            })}
          </span>
        );
      }

      // 1. If part is in protectedTerms, it just falls through to plain text
      if (protectedTerms.includes(part)) return part;

      // Prioritize special terms (with tooltip)
      const directClean = part.replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
      const directTooltip = specialTerms[part] || specialTerms[directClean] || specialTerms[`「${directClean}」`];
      if (directTooltip) {
        return (
          <span key={i} className="inline-flex border-b border-dashed cursor-help font-bold px-0.5 active:scale-95 transition-transform" style={{ color: readableTextColor(theme.primary), borderColor: `${theme.primary}80` }}
            onClick={(e) => {
              e.stopPropagation();
              const r = e.currentTarget.getBoundingClientRect();
              setTooltip({ title: directClean || part, text: directTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: true });
            }}
            onMouseEnter={(e) => { 
              if (tooltip?.pinned) return;
              const r = e.currentTarget.getBoundingClientRect(); 
              setTooltip({ title: directClean || part, text: directTooltip, x: r.left + r.width / 2, y: r.bottom, pinned: false }); 
            }}
            onMouseLeave={() => {
              if (!tooltip?.pinned) setTooltip(null);
            }}>{part}</span>
        );
      }

      // Highlight numbers
      if (/^[+-]?\d+(?:\.\d+)?%?$/.test(part)) return <span key={i} className="font-black text-[#FFD600]">{part}</span>;
      
      return part;
    });
  };

  const getIllustrationUrl = () => {
    const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';
    const folderName = char.folderName || char.name || '';
    
    let fileName = 'art01.webp';
    if (char.isTrailblazer) {
      fileName = gender === 'f' ? "art01.webp" : "art01-01.webp";
    } else if (isASMode && char.hasASBuff) {
      // AS 전용 일러스트 (파일명 규칙: art01_as.webp)
      fileName = 'art01_as.webp';
    }
    
    if (char.fixedUrl) return char.fixedUrl;
    
    return `${CDN_URL}/hsr%20images/캐릭터/${safeEncodeURIComponent(folderName)}/${fileName}`;
  };

  // 1. 웹 공유 API (Native Share)
  const handleShare = async () => {
    const shareData = {
      title: `${t(char.name)} | RIRA ARCHIVE`,
      text: `${t(char.name)} ${t('캐릭터의 상세 공략과 데이터를 확인해보세요!')}`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) { console.log('공유 취소됨:', err); }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert(t('링크가 클립보드에 복사되었습니다.'));
    }
  };

  // 2. 빌드 카드 이미지 생성 (HTML to Image)
  const handleDownloadImage = async () => {
    if (!characterCardRef.current) return;
    try {
      const dataUrl = await htmlToImage.toPng(characterCardRef.current, { quality: 0.95, backgroundColor: '#121212' });
      const link = document.createElement('a');
      link.download = `${char.name}_RIRA_ARCHIVE.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('이미지 캡처 오류:', err);
    }
  };

  // 4. 구형 브라우저/HTTP 환경 대응용 함수
  const fallbackCopyText = (text: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error("Fallback 복사 실패:", err);
    }
    document.body.removeChild(textArea);
  };

  // 4. 재료 리스트 클립보드 복사 (Data Export)
  const handleCopyMaterials = () => {
    // 1. 데이터 존재 여부 정밀 체크
    if (!char || !char.materials_v2) {
      console.error("복사할 재료 데이터가 없습니다.", char);
      alert(t('재료 데이터가 등록되지 않은 캐릭터입니다.'));
      return;
    }

    const asc = char.materials_v2.ascension?.map((m: any) => `${t(m.name)} x${typeof m.count === 'number' ? m.count.toLocaleString() : m.count}`).join(', ') || t('정보 없음');
    const trc = char.materials_v2.traces?.map((m: any) => `${t(m.name)} x${typeof m.count === 'number' ? m.count.toLocaleString() : m.count}`).join(', ') || t('정보 없음');
    
    const text = `[${t(char.name)} ${t('육성 재료 리스트')}]\n\n■ ${t('돌파 재료')}\n${asc}\n\n■ ${t('행적 재료')}\n${trc}\n\n출처: RIRA ARCHIVE`;

    // 2. 최신 navigator.clipboard 시도
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => {
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000);
        })
        .catch((err) => {
          console.error("클립보드 복사 실패:", err);
          fallbackCopyText(text); // 실패 시 구형 방식으로 전환
        });
    } else {
      // 3. 비보안(HTTP) 환경을 위한 구형 복사 방식
      fallbackCopyText(text);
    }
  };

  const characterSeo = getHsrCharacterSeo({ name: t(char.name), attribute: t(char.attribute), path: t(char.path) });

  const faqData = useMemo(() => {
    if (!char) return [];
    const questions = [
      {
        question: `${t(char.name)} ${t('의 전투 속성과 운명의 길은 무엇인가요?')}`,
        answer: `${t(char.name)}${t('은(는)')} ${t('붕괴: 스타레일의')} ${t(char.attribute)} ${t('속성 및')} ${t(char.path)} ${t('운명의 길 캐릭터입니다.')}`
      }
    ];

    if (char.materials_v2?.ascension && char.materials_v2.ascension.length > 0) {
      questions.push({
        question: `${t(char.name)} ${t('의 돌파를 위해 필요한 주요 재료는 무엇인가요?')}`,
        answer: `${t(char.name)}${t('의 캐릭터 돌파를 위해서는')} ${char.materials_v2.ascension.slice(0, 3).map((m: any) => t(m.name)).join(', ')} ${t('등의 육성 재료가 필요합니다.')}`
      });
    }

    if (char.baseStats) {
      // Calculate specifically at max level (80) for SEO accuracy
      const lvKey = 'lv80';
      const lvData = char.baseStats?.[lvKey] as Record<string, number> | undefined;
      const maxHp = lvData ? lvData['기초 HP'] : '---';
      const maxAtk = lvData ? lvData['기초 공격력'] : '---';
      const maxDef = lvData ? lvData['기초 방어력'] : '---';

      questions.push({
        question: `${t(char.name)} ${t('의 기본 기초 스탯(공격력, 방어력, HP)은 어떻게 되나요?')}`,
        answer: `${t(char.name)}${t('의 80레벨 기준 기초 HP는')} ${maxHp}, ${t('기초 공격력은')} ${maxAtk}, ${t('기초 방어력은')} ${maxDef}${t('입니다.')}`
      });
    }

    return questions;
  }, [char, t]);

  return (
    <div className="min-h-[100dvh] bg-[#0a0a0a] pb-24 font-sans selection:bg-brand-primary text-white overflow-visible break-keep">
      <SEO 
        title={characterSeo.title}
        description={characterSeo.description}
        image={getIllustrationUrl()}
        url={`/gallery/${gameId}/character/${char.id}`}
        gameCategory={t('붕괴: 스타레일')}
        itemType={t(char.path)}
        modifiedTime={lastUpdatedDate}
        faqData={faqData}
        breadcrumbData={[
          { name: t('홈'), url: '/' },
          { name: t('붕괴: 스타레일'), url: `/gallery/${gameId}` },
          { name: t('캐릭터'), url: `/gallery/${gameId}?menu=캐릭터` },
          { name: t(char.name), url: `/gallery/${gameId}/character/${char.id}` }
        ]}
      />
      {/* Item Modal */}
      {selectedItem && (
        <Suspense fallback={null}>
          <ItemDetailModal
            itemNameEn={selectedItem}
            isOpen
            onClose={() => setSelectedItem(null)}
          />
        </Suspense>
      )}

      {/* Tooltip / Popover */}
      {tooltip && (
        <div 
          className="fixed z-[1000] max-w-[calc(100vw-32px)] sm:max-w-[480px] w-max bg-[#121216]/95 backdrop-blur-2xl border border-white/20 rounded-2xl p-4 sm:p-5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-in fade-in zoom-in-95 duration-200"
          style={{ 
            left: Math.max(16, Math.min(window.innerWidth - 16, tooltip.x)), 
            top: tooltip.y + 8,
            transform: tooltip.x > window.innerWidth * 0.7 ? 'translateX(-85%)' : tooltip.x < window.innerWidth * 0.3 ? 'translateX(-15%)' : 'translateX(-50%)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 mb-2 pb-2 border-b border-white/10">
            <span className="font-black text-brand-accent text-sm flex items-center gap-1.5" style={{ color: readableTextColor(theme.primary) }}>
              <span>✦</span> {tooltip.title || t('용어 설명')}
            </span>
            <button 
              onClick={() => setTooltip(null)} 
              className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/15 text-gray-400 hover:text-white flex items-center justify-center text-xs transition-colors"
            >
              ✕
            </button>
          </div>
          <div className="text-white/90 text-base leading-[1.65] whitespace-pre-line font-medium max-h-[60vh] overflow-y-auto pr-1">
            {typeof tooltip.text === 'string' ? renderTextWithHighlights(tooltip.text) : tooltip.text}
          </div>
        </div>
      )}

      {/* Page Header */}
      <PageHeader gameId={gameId} category={t("캐릭터")} title={t(char.name)} />

      <DetailStickyNav
        tabs={[
          { id: 'overview', label: t('개요') },
          { id: 'stats', label: t('기본 스탯') },
          { id: 'materials', label: t('육성 재료') },
          { id: 'skills', label: t('행적 & 스킬') },
          { id: 'equipment', label: t('종결 장비') },
          ...(hasParties ? [{ id: 'synergy', label: t('추천 파티') }] : [])
        ]}
        activeColor={theme.primary}
      />

      <div className="max-w-[1600px] mx-auto px-4 md:px-8 mt-4 space-y-6">
        {/* Profile Header: Image & Consolidated Info */}
        <div id="overview" className="relative grid grid-cols-1 lg:grid-cols-[500px_1fr] gap-8 items-start border-b border-white/5 pb-8 scroll-mt-28">
          
          {/* Left: Image with Integrated Info Overlay */}
          <div className="relative group overflow-hidden rounded-3xl border border-white/10 bg-[#0f0f0f] aspect-[3/4.5] lg:aspect-auto lg:h-[min(750px,calc(100dvh-17rem))] lg:min-h-[480px]">
            <img 
              src={getIllustrationUrl()} 
              alt={`${t(char.name)} - ${t('리라 아카이브 캐릭터 정보 및 세팅 가이드')}`} 
              className="w-full h-full object-cover lg:object-top group-hover:scale-105 transition-transform duration-1000"
              fetchPriority="high"
              decoding="async"
              onError={(e) => {
                const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';
                if (e.currentTarget.src.includes('art01_as.webp')) {
                  e.currentTarget.src = e.currentTarget.src.replace('art01_as.webp', 'art01.webp');
                } else if (char.isTrailblazer && !e.currentTarget.src.includes('%EA%B0%9C%EC%B2%99%EC%9E%90/')) {
                  // 개척자 이미지 로드 실패 시 공통 폴더('개척자')에서 시도
                  const baseFolderName = safeEncodeURIComponent('개척자');
                  const currentFileName = gender === 'f' ? "art01.webp" : "art01-01.webp";
                  e.currentTarget.src = `${CDN_URL}/hsr%20images/캐릭터/${baseFolderName}/${currentFileName}`;
                }
              }}
            />
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent" />
            
            {/* Integrated Info Overlay (Bottom-Left) */}
            <div className="absolute bottom-8 left-8 right-8 space-y-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-brand-primary-text font-black text-xs opacity-80" style={{ color: readableTextColor(theme.primary) }}>
                  {t('운명의 길')} : {t(char.path)} | {t(char.attribute)}
                </div>
                <div className="flex items-end justify-between gap-4">
                  <h1 className="text-3xl md:text-5xl font-black text-white tracking-tighter leading-tight drop-shadow-lg">
                    {t(char.name)}
                  </h1>
                  {(guideManifest as Record<string, string>)[char.id] && <Link
                    to={`/gallery/${gameId}/character/${char.id}/guide`} 
                    className="mb-1 flex items-center gap-2 rounded-xl border border-white/20 bg-brand-primary px-5 py-2.5 text-xs font-black text-white transition-colors hover:brightness-110 whitespace-nowrap"
                    style={{ backgroundColor: theme.primary, color: textOn(theme.primary) }}
                  >
                    <BookOpen size={14} /> {t('세팅 공략')}
                  </Link>}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  {Array.from({ length: char.rarity }).map((_, i) => (
                    <Star key={i} size={18} fill={theme.primary} style={{ color: readableTextColor(theme.primary) }} className="drop-shadow-[0_0_8px_rgba(var(--theme-primary-rgb),0.6)]" />
                  ))}
                </div>
                <div className="rounded-lg border border-white/10 px-2 py-0.5 text-[11px] font-bold tracking-wide text-gray-400 opacity-70">
                   Ver {char.releaseVersion || '1.0'}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Consolidated Controls and Summary */}
          <div className="space-y-6 h-full flex flex-col">
            
            {/* 01. Active Controls (AS Mode / Gender) */}
            <div className="flex flex-wrap items-center gap-3 px-2">
              {rawChar?.hasASBuff && (
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
                  <button onClick={() => setIsASMode(false)} className={`px-4 py-1 rounded-lg text-[11px] font-black transition ${!isASMode ? 'bg-white/10 text-white' : 'text-gray-400'}`}>{t('Original')}</button>
                  <button onClick={() => setIsASMode(true)} className={`px-4 py-1 rounded-lg text-[11px] font-black transition ${isASMode ? 'bg-brand-primary text-white shadow-lg' : 'text-gray-400'}`}>{t('AS Remake')}</button>
                </div>
              )}
              {char.isTrailblazer && (
                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
                  <button onClick={() => setGender('m')} className={`px-5 py-1 rounded-lg text-[11px] font-black transition ${gender === 'm' ? 'bg-brand-primary text-white' : 'text-gray-400'}`}>{t('남성')}</button>
                  <button onClick={() => setGender('f')} className={`px-5 py-1 rounded-lg text-[11px] font-black transition ${gender === 'f' ? 'bg-brand-primary text-white' : 'text-gray-400'}`}>{t('여성')}</button>
                </div>
              )}
            </div>

            {/* 02. Level Slider & Visual Stats Card */}
            <section id="stats" className="space-y-6 rounded-2xl border border-white/10 bg-[#121212] p-6 scroll-mt-28">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/5 pb-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 text-lg font-black" style={{ backgroundColor: `${theme.primary}20`, color: readableTextColor(theme.primary), borderColor: `${theme.primary}60` }}>01</div>
                  <h2 className="text-2xl font-black text-white">{t('기본 스탯')}</h2>
                </div>
                <div className="flex flex-col gap-1.5 flex-1 max-w-md relative pt-6">
                  {/* Floating Level Label */}
                  <div 
                    className="pointer-events-none absolute top-0 -translate-x-1/2 rounded px-2 py-0.5 text-xs font-black text-black transition-[left] duration-75"
                    style={{ 
                      left: `${(levelIdx / 7) * 100}%`,
                      backgroundColor: theme.primary,
                      color: textOn(theme.primary),
                      boxShadow: `0 0 10px ${theme.primary}40`
                    }}
                  >
                    Lv.{currentLevel}
                  </div>
                  <input type="range" min="0" max="7" value={levelIdx} onChange={(e) => setLevelIdx(parseInt(e.target.value))} className="range-slider w-full" style={{ color: readableTextColor(theme.primary) }} />
                  <div className="flex justify-between text-[11px] font-black uppercase text-gray-400 px-0.5">
                    <span>1</span>
                    <span>80</span>
                  </div>
                </div>
              </div>

              {/* Vertical Stats List */}
              <div className="flex flex-col">
                <StatRow label={t("기초 HP")} value={calculateStat('hp')} color={theme.primary} />
                <StatRow label={t("기초 공격력")} value={calculateStat('atk')} color={theme.primary} />
                <StatRow label={t("기초 방어력")} value={calculateStat('def')} color={theme.primary} />
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="flex flex-col items-center justify-center py-4 border-t border-white/10">
                    <span className="text-[11px] font-bold text-gray-400 mb-1">{t("속도")}</span>
                    <span className="text-xl font-black text-white tabular-nums">{char.baseStats?.speed || 0}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center py-4 border-t border-white/10">
                    <span className="text-[11px] font-bold text-gray-400 mb-1">{t("도발")}</span>
                    <span className="text-xl font-black text-white tabular-nums">{char.baseStats?.taunt || 0}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center py-4 border-t border-white/10">
                    <span className="text-[11px] font-bold text-gray-400 mb-1">{t("에너지")}</span>
                    <span className="text-xl font-black text-white tabular-nums">{char.baseStats?.energy || 0}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* 03. Profile/Story Section (Toggle) */}
            <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#121212]">
              <button 
                onClick={() => setIsProfileExpanded(!isProfileExpanded)}
                className="group flex w-full items-center justify-between p-6 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-4">
                   <span className="text-lg font-black" style={{ color: readableTextColor(theme.primary) }}>02</span>
                   <h2 className="text-lg font-black text-white">{t('캐릭터 소개')}</h2>
                </div>
                <div className={`text-gray-400 transition-transform duration-300 ${isProfileExpanded ? 'rotate-180' : ''}`}>
                   <ChevronDown size={18} />
                </div>
              </button>
              <div className={`transition-[max-height,opacity,padding] duration-300 ${isProfileExpanded ? 'max-h-[1000px] opacity-100 pb-6' : 'max-h-0 opacity-0'}`}>
                <div className="border-t border-white/5 px-6 pt-6">
                  <div className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-gray-300">
                    {t(char.autoDescription || char.briefInfo || char.brief || '프로필 정보가 등록되지 않았습니다.')}
                  </div>
                </div>
              </div>
            </section>

          </div>
        </div>

        {/* 03 Metadata */}
        <section className="space-y-8">
          <SectionHeader 
            num="03" 
            title={t("캐릭터 프로필 & 성우 정보")} 
            theme={theme} 
            expanded={isMetadataExpanded} 
            onToggle={() => setIsMetadataExpanded(!isMetadataExpanded)} 
          />
          <div className={`overflow-hidden transition-[max-height,opacity,padding] duration-700 ease-in-out ${isMetadataExpanded ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0'}`}>
            <div className="space-y-6">
              {/* Metadata Cards Grid */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <MetadataCard label={t("운명의 길")} value={t(char.path)} icon={<Compass size={20} />} theme={theme} />
                <MetadataCard label={t("전투 속성")} value={t(char.attribute)} icon={<Zap size={20} />} theme={theme} />
                <MetadataCard label={t("소속 세력")} value={t(char.affiliation || 'Unknown')} icon={<MapPin size={20} />} theme={theme} />
                <MetadataCard label={t("출시 버전")} value={`v${char.releaseVersion || '1.0'}`} icon={<History size={20} />} theme={theme} />
              </div>

              {/* Voice Actors Card */}
              <div className="space-y-6 rounded-2xl border border-white/10 bg-[#121212] p-8">
                <div className="flex items-center gap-3 border-b border-white/5 pb-4">
                  <Globe size={18} className="text-gray-400" />
                  <h3 className="text-sm font-black text-white">{t("성우 정보 리스트")}</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {char.voiceActors?.split('/').map((n: string, i: number) => (
                    <div key={i} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-4 transition-colors hover:bg-white/[0.06]">
                      <div className="flex items-center gap-3">
                        <Flag code={['kr', 'us', 'cn', 'jp'][i] || 'un'} />
                        <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">{['KR', 'EN', 'CN', 'JP'][i]}</span>
                      </div>
                      <span className="text-lg font-black text-gray-200 group-hover:text-white">{t(n.trim())}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 04 Materials */}
        <section id="materials" className="space-y-8 scroll-mt-28">
          <SectionHeader num="04" title={t("육성 재료")} theme={theme} />
          <div className="flex flex-col gap-10">
            <div className="space-y-8 rounded-2xl border border-white/10 bg-[#121212] p-6 md:p-10">
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
                 <div className="flex items-center gap-4">
                   <Package size={22} className="text-gray-400" />
                   <span className="text-xl font-black">{t("돌파 재료")}</span>
                 </div>
                 <button onClick={handleCopyMaterials} className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-gray-400 hover:text-white transition">
                   {isCopied ? <CheckCircle2 size={14} className="text-green-500" /> : <Copy size={14} />}
                   {isCopied ? t('복사 완료!') : t('재료 리스트 복사')}
                 </button>
               </div>
               <div className="flex flex-wrap justify-center gap-8 px-4">
                  {char.materials_v2?.ascension?.map((m: any, i: number) => (<HsrItemIcon key={i} name={m.name} count={m.count} rarityOverride={m.rarity} onClick={() => setSelectedItem(m.name)} />)) || <p className="text-gray-400 italic">{t('데이터가 없습니다.')}</p>}

               </div>
            </div>
            <div className="space-y-8 rounded-2xl border border-white/10 bg-[#121212] p-6 md:p-10">
               <div className="flex items-center gap-4 border-b border-white/5 pb-6">
                 <Sparkles size={22} className="text-gray-400" />
                 <span className="text-xl font-black">{t("행적 재료")}</span>
               </div>
               <div className="flex flex-nowrap overflow-x-auto gap-6 pb-4 scrollbar-hide items-start justify-center">
                  {char.materials_v2?.traces?.map((m: any, i: number) => (<HsrItemIcon key={i} name={m.name} count={m.count} rarityOverride={m.rarity} onClick={() => setSelectedItem(m.name)} />)) || <p className="text-gray-400 italic">{t('데이터가 없습니다.')}</p>}
                  <div className="w-8 shrink-0" />
               </div>
            </div>
          </div>
        </section>
        
        <div id="skills" className="scroll-mt-28">
          <SkillAndEidolonSection 
            char={char} 
            gender={gender} 
            setGender={setGender}
            theme={theme} 
            renderContent={renderTextWithHighlights} 
            setTooltip={setTooltip}
          />
        </div>

        {/* Recommended Synergy / Team Formations */}
        {hasParties && (
          <div id="synergy" className="scroll-mt-28">
            <DeferredSection minHeight={320}>
              <Suspense fallback={<DeferredFallback />}>
                <SynergyDeck
                  characterName={char?.id || charName || ''}
                  gameId="hsr"
                  theme={theme}
                  sectionNum={hsrSynergySectionNum}
                />
              </Suspense>
            </DeferredSection>
          </div>
        )}

        {/* Entity Graph: Recommended Equipment & Synergies */}
        <div id="equipment" className="scroll-mt-28">
          <DeferredSection minHeight={320}>
            <Suspense fallback={<DeferredFallback />}>
              <HsrEntityGraphSection
                character={char}
                theme={theme}
              />
            </Suspense>
          </DeferredSection>
        </div>
        

        {/* E-E-A-T Authorship & Methodology Note */}
        <section className="mt-12 pt-8 border-t border-white/5">
          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl border border-white/5 bg-white/[0.02] px-6 py-8 md:flex-row">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center border border-brand-primary/20">
                <Users size={20} className="text-brand-primary-text" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-black text-white">{t('데이터 출처')}</h4>
                <p className="text-[11px] text-gray-400 font-medium">{t('작성·검수')}: <span className="text-brand-accent font-black">RIRA ARCHIVE</span></p>
              </div>
            </div>
            <div className="text-xs text-gray-400 max-w-md text-center md:text-right font-medium leading-relaxed">
              {t('게임 내 정보를 바탕으로 작성한 가이드입니다. 업데이트에 따라 내용이 달라질 수 있습니다.')}
            </div>
          </div>
          {char && (
            <div className="mt-4 flex flex-col sm:flex-row justify-between items-center gap-4">
              <button 
                onClick={() => setIsFeedbackModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-gray-400 hover:text-white hover:bg-white/10 hover:border-brand-primary/50 transition uppercase tracking-widest"
              >
                <MessageSquareWarning size={14} />
                {t('데이터 오류 제보')}
              </button>
              <p className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">
                {t('최종 업데이트')} : {lastUpdatedDate} (v{char.releaseVersion || '1.0'})
              </p>
            </div>
          )}

          {/* Review Board (Comments) */}
          <DeferredSection minHeight={240}>
            <Suspense fallback={<DeferredFallback />}>
              <CharacterReviewBoard
                characterId={char?.id || charName || ''}
                gameId={gameId || 'hsr'}
              />
            </Suspense>
          </DeferredSection>


        </section>

        {isFeedbackModalOpen && (
          <Suspense fallback={null}>
            <FeedbackReportModal
              isOpen={isFeedbackModalOpen}
              onClose={() => setIsFeedbackModalOpen(false)}
              contextData={{
                gameId,
                targetId: char?.id || charName,
                targetName: char?.name || charName,
                type: 'character'
              }}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};

const SectionHeader: React.FC<{ 
  num: string; 
  title: string; 
  theme: { primary: string; secondary: string; shadow: string }; 
  expanded?: boolean; 
  onToggle?: () => void 
}> = ({ num, title, theme, expanded, onToggle }) => (
  <div className="flex items-center justify-between w-full group">
    <div className="flex items-center gap-4 md:gap-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 text-lg font-black md:h-14 md:w-14 md:text-xl" style={{ backgroundColor: `${theme.primary}20`, color: readableTextColor(theme.primary), borderColor: `${theme.primary}60` }}>{num}</div>
      <h2 className="py-1 text-xl font-black leading-none text-white md:text-2xl">{title}</h2>
    </div>
    {onToggle && (<button type="button" onClick={onToggle} aria-expanded={expanded} aria-label={`${title} ${expanded ? '접기' : '펼치기'}`} className="rounded-xl border border-white/10 bg-white/5 p-3 transition-colors hover:bg-white/10">{expanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}</button>)}
  </div>
);

const MetadataCard: React.FC<{ 
  label: string; 
  value: string; 
  icon: React.ReactNode; 
  theme: { primary: string } 
}> = ({ label, value, icon, theme }) => (
  <div className="min-w-0 rounded-2xl border border-white/10 bg-[#121212] p-6 transition-colors hover:bg-[#171717]">
    <div className="mb-4 flex items-center gap-3">
      <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400" style={{ color: readableTextColor(theme.primary) }}>
        {icon}
      </div>
      <span className="text-xs font-bold text-gray-400">{label}</span>
    </div>
    <div className="truncate text-xl font-black tracking-tight text-white">{value}</div>
  </div>
);

const StatCard: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="space-y-4 group">
    <div className="text-[11px] font-black text-gray-400 uppercase tracking-widest group-hover:text-gray-400 transition-colors">{label}</div>
    <div className="text-3xl font-black tabular-nums text-white group-hover:text-brand-accent transition">{value}</div>
  </div>
);

export default CharacterDetail;
