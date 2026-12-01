
import React, { Suspense, lazy, useState, useMemo, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router';
import { useHasRecommendedParties } from '../../common-hub/hooks/useHasRecommendedParties';
import { getPublishedGuides } from '../../common-hub/data/guideSummaries';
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
  MessageSquareWarning,
  Book,
  Calendar,
  Swords
} from 'lucide-react';
import * as htmlToImage from 'html-to-image';
import { GLOBAL_SPECIAL_TERMS } from '../data/terms';
import ItemIcon from '../../common-hub/components/ItemIcon';
import NTESkillAndAwakeningSection from '../components/NTESkillAndAwakeningSection';
import NTEConsoleLayoutSection from '../components/NTEConsoleLayoutSection';
import SEO from '../../common-hub/components/SEO';
import { getNteCharacterSeo } from '../../common-hub/utils/nteCharacterSeo.js';
import PageHeader from '../../common-hub/components/PageHeader';
import CharacterDetailLayout from '../../common-hub/components/characterDetail/CharacterDetailLayout';
import { NTE_CHARACTER_DATA } from '../data/characterData';
import { useTranslation } from 'react-i18next';
import { safeEncodeURIComponent, CDN_URL } from '../../common-hub/utils/assetManager';
import StatRow from '../../common-hub/components/StatRow';
import { readableTextColor, textOn } from '../../common-hub/utils/colorContrast';

const ItemDetailModal = lazy(() => import('../../common-hub/components/ItemDetailModal'));
const CharacterReviewBoard = lazy(() => import('../../common-hub/components/CharacterReviewBoard'));
const FeedbackReportModal = lazy(() => import('../../common-hub/components/FeedbackReportModal'));
const NteEntityGraphSection = lazy(() => import('../components/NteEntityGraphSection'));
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
const CDN_BASE = CDN_URL;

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

const CharacterDetailNTE: React.FC = () => {
  const { charName } = useParams<{ charName: string }>();
  const gameId = 'nte';
  const { t } = useTranslation();
  
  const CHARACTER_DB = NTE_CHARACTER_DATA;
  const [levelIdx, setLevelIdx] = useState(7);
  
  const [gender, setGender] = useState<'m' | 'f'>('f');
  const [selectedSkinIndex, setSelectedSkinIndex] = useState<number>(0);
  const [isSkinDropdownOpen, setIsSkinDropdownOpen] = useState(false);
  
  const [tooltip, setTooltip] = useState<{ title?: string; text: string; x: number; y: number; pinned?: boolean } | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const characterCardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleOutsideClick = () => {
      if (tooltip?.pinned) setTooltip(null);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [tooltip]);

  const rawChar = useMemo(() => CHARACTER_DB.find((c: any) => c.id === charName || c.name === charName || c.originalName === charName), [CHARACTER_DB, charName]);

  // AS Mode State
  const [isASMode, setIsASMode] = useState(false);

  useEffect(() => {
    if (rawChar?.hasASBuff) {
      setIsASMode(true);
    } else {
      setIsASMode(false);
    }
  }, [rawChar]);

  // Preload base and skin images to prevent delay when switching skins
  useEffect(() => {
    if (rawChar) {
      const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';
      const folderName = rawChar.folderName || rawChar.name || '';
      
      const baseImg = new Image();
      const fileName = folderName === '감정사' ? '감정사_f' : folderName;
      baseImg.src = `${CDN_URL}/nte%20images/skills/${safeEncodeURIComponent(folderName)}/${safeEncodeURIComponent(fileName)}.webp`;

      if (rawChar.skins && rawChar.skins.length > 0) {
        rawChar.skins.forEach((skinName: string) => {
          const img = new Image();
          img.src = `${CDN_URL}/nte%20images/skills/${safeEncodeURIComponent(folderName)}/${safeEncodeURIComponent(skinName)}.webp`;
        });
      }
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
    
    const getSkillIcon = (text: string, defaultIcon: string) => {
      if (!text) return defaultIcon;
      // Extract custom skill name if it follows the format "Skill Name : Description" or "Skill Name: Description"
      const match = text.match(/^([^\:\n]+)\s*\:/);
      if (match) {
        return match[1].trim();
      }
      return defaultIcon;
    };

    // Convert NTE skills to structured array for SkillAndEidolonSection
    const skills = rawChar.skills || [];

    const eidolons = [];
    if (rawChar.awakenings) {
      // Split by "1.", "2.", etc. or "각성 1", "각성 2", etc.
      const parts = rawChar.awakenings.split(/(?:^|\n)(?:[1-6]\.|각성\s*[1-6][\s\:\.]*)/).filter((p: string) => p.trim());
      if (parts.length > 1) {
        parts.forEach((part: string, index: number) => {
          eidolons.push({ 
            id: `awakenings_${index+1}`, 
            rank: index + 1, 
            name: `각성 ${index + 1}`, 
            description: part.trim(), 
            iconKey: `각성${index + 1}` 
          });
        });
      } else {
        // Fallback: split by double newlines (\n\n) to extract 6 awakenings (Name on first line, desc on rest)
        const blocks = rawChar.awakenings.split(/\n\n+/).filter((p: string) => p.trim());
        if (blocks.length === 6 || blocks.length > 1) {
          blocks.forEach((block: string, index: number) => {
            const lines = block.split('\n');
            const name = lines[0].replace(/\*\*/g, '').trim();
            const description = lines.slice(1).join('\n').trim();
            eidolons.push({ 
              id: `awakenings_${index+1}`, 
              rank: index + 1, 
              name: name || `각성 ${index + 1}`, 
              description: description || block.trim(), 
              iconKey: `각성${index + 1}` 
            });
          });
        } else {
          eidolons.push({ id: 'awakenings', rank: 1, name: '각성', description: rawChar.awakenings, iconKey: '각성1' });
        }
      }
    }
    // Parse growth stats for HSR level slider
    const parsedBaseStats: any = {};
    if (rawChar.growthStats) {
      const cleanStats = rawChar.growthStats.replace(/\*\*/g, '');
      const lines = cleanStats.split('\n');
      for (const line of lines) {
        // Parse 5 values: Level, HP, ATK, DEF, CRIT Rate, CRIT DMG
        const match = line.match(/(\d+)\s*:\s*([\d,]+)\s+([\d,]+)\s+([\d,]+)\s+([\d\.%]+)\s+([\d\.%]+)/);
        if (match) {
          parsedBaseStats[`lv${match[1]}`] = {
            "기초 HP": parseInt(match[2].replace(/,/g, '')),
            "기초 공격력": parseInt(match[3].replace(/,/g, '')),
            "기초 방어력": parseInt(match[4].replace(/,/g, '')),
            "치명 확률": match[5],
            "치명 피해": match[6]
          };
        }
      }
    }

    return { 
      ...rawChar,
      skills,
      eidolons,
      baseStats: Object.keys(parsedBaseStats).length > 0 ? parsedBaseStats : null,
      materials_v2: rawChar.materials_v2 || {
        ascension: rawChar.ascensionMaterials ? [{ name: rawChar.ascensionMaterials }] : [],
        traces: rawChar.skillMaterials ? [{ name: rawChar.skillMaterials }] : []
      }
    };
  }, [rawChar]);

  const lastUpdatedDate = char ? (VERSION_UPDATES[char.releaseVersion || '1.0'] || '2026-05-23') : '2026-05-23';

  const theme = useMemo(() => {
    if (!char) return { primary: '#7E30E1', secondary: '#E26EE5', shadow: 'rgba(126, 48, 225, 0.4)' };
    const ELEMENT_THEMES: Record<string, { primary: string, secondary: string, shadow: string }> = {
      '번개': { primary: '#b485ff', secondary: '#8946ff', shadow: 'rgba(180, 133, 255, 0.4)' },
      '물리': { primary: '#a3a6ad', secondary: '#75787f', shadow: 'rgba(163, 166, 173, 0.4)' },
      '화염': { primary: '#ff6252', secondary: '#d93a2b', shadow: 'rgba(255, 98, 82, 0.4)' },
      '얼음': { primary: '#52b0ff', secondary: '#2b8ad9', shadow: 'rgba(82, 176, 255, 0.4)' },
      '바람': { primary: '#44d7a8', secondary: '#23a37b', shadow: 'rgba(68, 215, 168, 0.4)' },
      '양자': { primary: '#7064d7', secondary: '#483c9c', shadow: 'rgba(112, 100, 215, 0.4)' },
      '허수': { primary: '#e3d266', secondary: '#b8a63c', shadow: 'rgba(227, 210, 102, 0.4)' },
      '기류': { primary: '#44d7a8', secondary: '#23a37b', shadow: 'rgba(68, 215, 168, 0.4)' },
      '전도': { primary: '#b485ff', secondary: '#8946ff', shadow: 'rgba(180, 133, 255, 0.4)' },
      '회절': { primary: '#e3d266', secondary: '#b8a63c', shadow: 'rgba(227, 210, 102, 0.4)' },
      '인멸': { primary: '#7064d7', secondary: '#483c9c', shadow: 'rgba(112, 100, 215, 0.4)' },
      '용융': { primary: '#ff6252', secondary: '#d93a2b', shadow: 'rgba(255, 98, 82, 0.4)' },
      '응결': { primary: '#52b0ff', secondary: '#2b8ad9', shadow: 'rgba(82, 176, 255, 0.4)' },
      '빛': { primary: '#f1f5f9', secondary: '#ffffff', shadow: 'rgba(241, 245, 249, 0.4)' },
      '주': { primary: '#f43f5e', secondary: '#fb7185', shadow: 'rgba(244, 63, 94, 0.4)' },
      '암': { primary: '#a78bfa', secondary: '#c4b5fd', shadow: 'rgba(167, 139, 250, 0.4)' },
      '령': { primary: '#34d399', secondary: '#6ee7b7', shadow: 'rgba(52, 211, 153, 0.4)' },
      '상': { primary: '#fbbf24', secondary: '#fde047', shadow: 'rgba(251, 191, 36, 0.4)' },
      '혼': { primary: '#38bdf8', secondary: '#7dd3fc', shadow: 'rgba(56, 189, 248, 0.4)' },
      'Fire': { primary: '#ff6252', secondary: '#d93a2b', shadow: 'rgba(255, 98, 82, 0.4)' },
      'Ice': { primary: '#52b0ff', secondary: '#2b8ad9', shadow: 'rgba(82, 176, 255, 0.4)' },
      'Wind': { primary: '#44d7a8', secondary: '#23a37b', shadow: 'rgba(68, 215, 168, 0.4)' },
      'Lightning': { primary: '#b485ff', secondary: '#8946ff', shadow: 'rgba(180, 133, 255, 0.4)' },
      'Physical': { primary: '#a3a6ad', secondary: '#75787f', shadow: 'rgba(163, 166, 173, 0.4)' },
      'Quantum': { primary: '#7064d7', secondary: '#483c9c', shadow: 'rgba(112, 100, 215, 0.4)' },
      'Imaginary': { primary: '#e3d266', secondary: '#b8a63c', shadow: 'rgba(227, 210, 102, 0.4)' },
    };
    const currentAttr = char.attribute || char.abilityAttribute;
    return ELEMENT_THEMES[currentAttr] || { primary: '#7E30E1', secondary: '#E26EE5', shadow: 'rgba(126, 48, 225, 0.4)' };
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


  const hasParties = useHasRecommendedParties('nte', char?.name || charName || '');
  if (!char) return <div className="p-20 text-center text-white font-black uppercase italic">{t('Character Registry Not Found')}</div>;

  const currentLevel = LEVEL_STEPS[levelIdx];

  const calculateStat = (statType: 'hp' | 'atk' | 'def' | 'crit_rate' | 'crit_dmg'): string | number => {
    const dataKeys: Record<string, string> = { 
      hp: '기초 HP', 
      atk: '기초 공격력', 
      def: '기초 방어력',
      crit_rate: '치명 확률',
      crit_dmg: '치명 피해'
    };
    const key = dataKeys[statType];
    const lvKey = `lv${currentLevel}` as keyof typeof char.baseStats;
    const lvData = char.baseStats?.[lvKey] as Record<string, number | string> | undefined;
    if (lvData && lvData[key] !== undefined) return lvData[key];
    return '---';
  };

  const renderTextWithHighlights = (text: string) => {
    if (!text) return [];
    const noHtmlText = text.replace(/<[^>]*>/g, '');
    const processedText = noHtmlText.replace(/\{F#([^}]*)\}=\{M#([^}]*)\}/g, (_, f, m) => gender === 'f' ? f : m);
    
    // Add protected terms that shouldn't be broken up
    const protectedTerms = ["Mar. 7th", "Mar. 7th (수렵)"]; 
    const sortedKeys = [...Object.keys(specialTerms), ...protectedTerms].sort((a, b) => b.length - a.length);
    
    // Construct regex
    const combinedRegex = new RegExp(`({icon:[^}]+}|\\*\\*[^*]+\\*\\*|==[^=]+==|${sortedKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|(?:[가-힣a-zA-Z]+속성\\s*)?(?:이능력\\s*)?피해(?!\\s*보너스)|[+-]?\\d+(?:\\.\\d+)?%?)`, 'g');
    
    return text.split('\n').map((line, lineIdx, linesArray) => {
      let processedLine = line.replace(/<[^>]*>/g, '').replace(/\{F#([^}]*)\}=\{M#([^}]*)\}/g, (_, f, m) => gender === 'f' ? f : m);
      // Clean stray unmatched ** (e.g. "**- 각성 6회 시 추가 획득" or leading/trailing lone **)
      if (processedLine.startsWith('**- ') && (processedLine.match(/\*\*/g) || []).length % 2 !== 0) {
        processedLine = processedLine.replace(/^\*\*\s*-\s*/, '- ');
      }
      if ((processedLine.match(/\*\*/g) || []).length % 2 !== 0) {
        processedLine = processedLine.replace(/(^|\s)\*\*(?!\*)/g, '$1').replace(/(?<!\*)\*\*(\s|$)/g, '$1');
      }
      
      const parts = processedLine.split(combinedRegex).map((part, i) => {
        if (!part) return null;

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
              <span key={i} className="font-black inline-flex border-b border-dashed cursor-help active:scale-95 transition-transform" style={{ color: '#b892ff', borderColor: '#b892ff80' }}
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
            <span key={i} className="font-black" style={{ color: '#b892ff' }}>
              {innerParts.map((innerPart, j) => {
                const subClean = innerPart.replace(/^[「『\[<]+|[」』\]>]+$/g, '').trim();
                const subTooltip = specialTerms[innerPart] || specialTerms[subClean] || specialTerms[`「${subClean}」`];
                if (subTooltip) {
                  return (
                    <span key={j} className="inline-flex border-b border-dashed cursor-help font-black active:scale-95 transition-transform" style={{ color: '#b892ff', borderColor: '#b892ff80' }}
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

        // 1. If part is in protectedTerms, it just falls through to plain text
        if (protectedTerms.includes(part)) return part;

        // Prioritize special terms (with tooltip)
        if (specialTerms[part]) {
          return (
            <span key={i} className="inline-flex border-b border-dashed cursor-help font-bold px-0.5" style={{ color: '#b892ff', borderColor: '#b892ff80' }}
              onMouseEnter={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTooltip({ text: specialTerms[part], x: r.left, y: r.top }); }}
              onMouseLeave={() => setTooltip(null)}>{part}</span>
          );
        }

        // Highlight numbers
        if (/^[+-]?\d+(?:\.\d+)?%?$/.test(part)) return <span key={i} className="font-black text-[#FFD600]">{part}</span>;
        
        // Highlight damage
        if (part.endsWith('피해') && !part.includes('보너스') && part.length <= 15) {
          return <span key={i} className="font-black" style={{ color: '#c4b5fd' }}>{part}</span>;
        }
        
        return part;
      });

      const isTitleLine = /^<[^>]*>|^\*\*.+?\*\*$/.test(line.trim().replace(/<[^>]*>/g, ''));
      // HTML 태그를 무시하고 텍스트가 온전히 ** 로 둘러싸여 있는지 확인합니다.
      const isPureBold = /^\*\*.+?\*\*$/.test(line.trim());
      const marginClass = lineIdx === linesArray.length - 1 
        ? (isPureBold && lineIdx !== 0 ? "mt-4" : "")
        : (isPureBold ? (lineIdx === 0 ? "mb-1.5" : "mb-1.5 mt-4") : "mb-5");

      return (
        <div key={lineIdx} className={marginClass}>
          {parts}
        </div>
      );
    });
  };

  const getIllustrationUrl = (skinIndex: number = selectedSkinIndex) => {
    const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';
    const folderName = char.folderName || char.name || '';
    
    if (char.fixedUrl) return char.fixedUrl;
    
    const isProtagonist = folderName === '감정사';
    const suffix = isProtagonist ? `_${gender}` : '';

    if (char.skins && char.skins.length > 0 && skinIndex > 0) {
      const skinName = char.skins[skinIndex - 1];
      return `${CDN_URL}/nte%20images/skills/${safeEncodeURIComponent(folderName)}/${safeEncodeURIComponent(skinName)}${suffix}.webp`;
    }
    
    return `${CDN_URL}/nte%20images/skills/${safeEncodeURIComponent(folderName)}/${safeEncodeURIComponent(folderName)}${suffix}.webp`;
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
    
    const text = `[${t(char.name)} ${t('육성 재료 리스트')}]\n\n■ ${t('돌파 재료')}\n${asc}\n\n■ ${t('스킬 재료')}\n${trc}\n\n출처: RIRA ARCHIVE`;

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

  const characterSeo = getNteCharacterSeo(char.name);
  const characterUrl = characterSeo.url;

  // 용어 칸: 툴팁 사전 가운데 이 캐릭터의 스킬·각성 본문에 실제로 나오는 용어만 모은다.
  const termBody = [
    ...(char.skills?.map((s: any) => s.description) || []),
    ...(char.eidolons?.map((e: any) => e.description) || []),
  ].filter((text: unknown) => typeof text === 'string').join('\n');
  const termEntries = Object.entries(specialTerms as Record<string, unknown>)
    .filter(([term, desc]) => typeof desc === 'string' && desc.trim() && !term.startsWith('「') && !/\d/.test(term) && termBody.includes(term))
    .sort(([a], [b]) => a.localeCompare(b, 'ko')) as Array<[string, string]>;

  const galleryItems = [
    { key: 'base', label: t('기본'), src: getIllustrationUrl(0), base: true },
    ...((char.skins || []) as string[]).map((skin, index) => ({ key: skin, label: t(skin), src: getIllustrationUrl(index + 1), base: false })),
  ];

  const detailSections = {
    stats: {
      content: (
        <div className="space-y-6 rounded-2xl border border-white/10 bg-[#121212] p-6">
          <div className="flex justify-end border-b border-white/5 pb-6">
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
              <input type="range" min="0" max="7" value={levelIdx} onChange={(e) => setLevelIdx(parseInt(e.target.value))} aria-label={t('레벨')} className="range-slider w-full" style={{ color: readableTextColor(theme.primary) }} />
              <div className="flex justify-between text-[11px] font-black uppercase text-gray-400 px-0.5">
                <span>1</span>
                <span>80</span>
              </div>
            </div>
          </div>

          {/* Vertical Stats List */}
          {char.baseStats && Object.keys(char.baseStats).length > 0 ? (
            <div className="flex flex-col">
              <StatRow label={t("기초 HP")} value={calculateStat('hp')} color={theme.primary} />
              <StatRow label={t("기초 공격력")} value={calculateStat('atk')} color={theme.primary} />
              <StatRow label={t("기초 방어력")} value={calculateStat('def')} color={theme.primary} />
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                  <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest mb-1">{t("치명 확률")}</span>
                  <span className="text-xl font-black text-white tabular-nums">{calculateStat('crit_rate')}</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                  <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest mb-1">{t("치명 피해")}</span>
                  <span className="text-xl font-black text-white tabular-nums">{calculateStat('crit_dmg')}</span>
                </div>
              </div>
            </div>
          ) : rawChar?.growthStats ? (
            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-white/80 whitespace-pre-wrap font-mono text-sm">
              {rawChar.growthStats.replace(/\*\*/g, '')}
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500">데이터 없음</div>
          )}
        </div>
      ),
    },
    growth: {
      note: t('육성 재료'),
      content: (
        <div className="flex flex-col gap-6">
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
              {char.materials_v2?.ascension?.map((m: any, i: number) => (<ItemIcon key={i} name={m.name} count={m.count} gameId="nte" onClick={() => setSelectedItem(m.name)} />)) || <p className="text-gray-400 italic">{t('데이터가 없습니다.')}</p>}
            </div>
          </div>
          <div className="space-y-8 rounded-2xl border border-white/10 bg-[#121212] p-6 md:p-10">
            <div className="flex items-center gap-4 border-b border-white/5 pb-6">
              <Sparkles size={22} className="text-gray-400" />
              <span className="text-xl font-black">{t("스킬 재료")}</span>
            </div>
            <div className="flex flex-nowrap overflow-x-auto gap-6 pb-4 scrollbar-hide items-start justify-center">
              {char.materials_v2?.traces?.map((m: any, i: number) => (<ItemIcon key={i} name={m.name} count={m.count} gameId="nte" onClick={() => setSelectedItem(m.name)} />)) || <p className="text-gray-400 italic">{t('데이터가 없습니다.')}</p>}
              <div className="w-8 shrink-0" />
            </div>
          </div>
        </div>
      ),
    },
    skills: {
      note: t('스킬 · 각성 · 콘솔 배치'),
      content: (
        <div className="space-y-12">
          <NTESkillAndAwakeningSection
            char={char}
            gender={gender}
            setGender={setGender}
            theme={theme}
            renderContent={renderTextWithHighlights}
            setTooltip={setTooltip}
          />
          <NTEConsoleLayoutSection
            characterName={char.name}
            consoleLayoutType={char.consoleLayoutType}
            theme={theme}
          />
        </div>
      ),
    },
    gear: {
      note: t('카트리지 · 전용 아크'),
      content: (
        <DeferredSection minHeight={320}>
          <Suspense fallback={<DeferredFallback />}>
            <NteEntityGraphSection character={char} theme={theme} />
          </Suspense>
        </DeferredSection>
      ),
    },
    ...(hasParties ? {
      party: {
        note: t('추천 파티 조합'),
        content: (
          <DeferredSection minHeight={320}>
            <Suspense fallback={<DeferredFallback />}>
              <SynergyDeck characterName={char?.name || charName || ''} gameId="nte" theme={theme} hideHeader className="!mt-0" />
            </Suspense>
          </DeferredSection>
        ),
      },
    } : {}),
    gallery: {
      note: galleryItems.length > 1 ? `${t('스킨')} ${galleryItems.length - 1}${t('종')}` : undefined,
      content: (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {galleryItems.map(item => (
            <li key={item.key} className="overflow-hidden rounded-2xl border border-white/10 bg-[#121212]">
              <div className="aspect-[3/4] bg-[#0f0f0f]">
                <img src={item.src} alt={`${t(char.name)} ${item.label}`} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
              </div>
              <p className="flex items-center justify-between gap-2 px-4 py-3 text-base font-bold">{item.base ? t(char.name) : item.label}<span className="shrink-0 text-sm font-semibold text-gray-400">{item.base ? t('기본') : t('스킨')}</span></p>
            </li>
          ))}
        </ul>
      ),
    },
    ...(termEntries.length ? {
      terms: {
        note: `${termEntries.length}${t('개')}`,
        content: (
          <dl className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-[#121212]">
            {termEntries.map(([term, desc]) => (
              <div key={term} className="grid gap-1 px-5 py-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-5 sm:px-6">
                <dt className="text-base font-bold" style={{ color: readableTextColor(theme.primary) }}>{term.replace(/[「」]/g, '')}</dt>
                <dd className="whitespace-pre-line text-base leading-relaxed text-gray-200">{desc.replace(/\*\*|==/g, '')}</dd>
              </div>
            ))}
          </dl>
        ),
      },
    } : {}),
  };

  const guideLink = (() => {
    const guide = getPublishedGuides('nte').find(article => article.characterId === char.id);
    return guide ? `/gallery/nte/guides/${encodeURIComponent(guide.slug)}` : '/gallery/nte?menu=공략';
  })();
  const lightText = char.attribute === '빛' || char.abilityAttribute === '빛';


  return (
    <div className="min-h-[100dvh] bg-[#0a0a0a] pb-24 font-sans selection:bg-brand-primary text-white overflow-visible break-keep">
      <SEO 
        title={characterSeo.title}
        description={characterSeo.description}
        image={getIllustrationUrl()}
        url={characterUrl}
        gameCategory={t('이환 (Neverness to Everness)')}
        itemType={t(char.arc)}
        modifiedTime={lastUpdatedDate}
        breadcrumbData={[
          { name: t('홈'), url: '/' },
          { name: t('이환 (Neverness to Everness)'), url: `/gallery/${gameId}` },
          { name: t('캐릭터'), url: `/gallery/${gameId}?menu=캐릭터` },
          { name: t(char.name), url: characterUrl }
        ]}
      />
      {/* Item Modal */}
      {selectedItem && (
        <Suspense fallback={null}>
          <ItemDetailModal
            itemNameEn={selectedItem}
            isOpen
            onClose={() => setSelectedItem(null)}
            gameId={gameId}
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
            <span className="font-black text-[#b892ff] text-sm flex items-center gap-1.5">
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

      <div className="max-w-[1600px] mx-auto px-4 md:px-8">
        <CharacterDetailLayout
          accent={theme.primary}
          heroRef={characterCardRef}
          art={
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0f0f0f] aspect-[3/4]">
              <img
                src={getIllustrationUrl()}
                alt={`${t(char.name)} - ${t('리라 아카이브 캐릭터 정보 및 세팅 가이드')}`}
                className="w-full h-full object-cover object-top"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          }
          heading={
            <>
              <div className="flex items-start gap-3">
                <p className="text-sm text-gray-400">{t('이환 (Neverness to Everness)')} {t('캐릭터')}</p>
                <div className="flex items-center gap-2 ml-auto">
                  <button onClick={handleShare} className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors" title={t('공유하기')} aria-label={t('공유하기')}><Share2 size={14} /></button>
                  <button onClick={handleDownloadImage} className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors" title={t('이미지 저장')} aria-label={t('이미지 저장')}><Download size={14} /></button>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
                <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                  {t(char.name)}
                </h1>
                <Link
                  to={guideLink}
                  className={`mb-1 flex items-center gap-2 rounded-xl border border-white/20 bg-brand-primary px-5 py-2.5 text-xs font-black transition-colors hover:brightness-110 whitespace-nowrap ${lightText ? 'text-gray-900' : 'text-white'}`}
                  style={{ backgroundColor: theme.primary, color: textOn(theme.primary) }}
                >
                  <BookOpen size={14} /> {t('세팅 공략')}
                </Link>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="flex gap-0.5" aria-label={`${char.rarity}${t('성')}`}>
                  {Array.from({ length: char.rarity }).map((_, i) => (
                    <Star key={i} size={18} fill={theme.primary} style={{ color: readableTextColor(theme.primary) }} />
                  ))}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm"><span className="text-gray-400">{t('아크')}</span> <span className="font-semibold">{t(char.arc)}</span></span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm"><span className="text-gray-400">{t('이능력 속성')}</span> <span className="font-semibold" style={{ color: readableTextColor(theme.primary) }}>{t(char.attribute)}</span></span>
                <span className="rounded-lg border border-white/10 px-2 py-0.5 text-[11px] font-bold tracking-wide text-gray-400">Ver {char.releaseVersion || '1.0'}</span>
              </div>
              {(rawChar?.hasASBuff || char.isTrailblazer || (char?.skins && char.skins.length > 0)) && (
                <div className="mt-4 flex flex-wrap items-center gap-3 relative z-30">
                  {rawChar?.hasASBuff && (
                    <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shadow-inner">
                      <button onClick={() => setIsASMode(false)} className={`px-4 py-1.5 rounded-lg text-xs font-black transition ${!isASMode ? 'bg-white/10 text-white' : 'text-gray-500'}`}>{t('Original')}</button>
                      <button onClick={() => setIsASMode(true)} className={`px-4 py-1.5 rounded-lg text-xs font-black transition ${isASMode ? `bg-brand-primary ${lightText ? 'text-gray-900' : 'text-white'} shadow-lg` : 'text-gray-500'}`}>{t('AS Remake')}</button>
                    </div>
                  )}
                  {char.isTrailblazer && (
                    <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl border border-white/10 shadow-inner">
                      <span className="text-xs font-black text-gray-400 pl-2 pr-1">{t('성별')}</span>
                      <button onClick={() => setGender('m')} className={`px-4 py-1 rounded-lg text-xs font-black transition ${gender === 'm' ? `bg-brand-primary ${lightText ? 'text-gray-900' : 'text-white'} shadow-lg` : 'text-gray-500 hover:bg-white/5'}`} style={gender === 'm' ? { backgroundColor: theme.primary } : {}}>{t('남성')}</button>
                      <button onClick={() => setGender('f')} className={`px-4 py-1 rounded-lg text-xs font-black transition ${gender === 'f' ? `bg-brand-primary ${lightText ? 'text-gray-900' : 'text-white'} shadow-lg` : 'text-gray-500 hover:bg-white/5'}`} style={gender === 'f' ? { backgroundColor: theme.primary } : {}}>{t('여성')}</button>
                    </div>
                  )}
                  {char?.skins && char.skins.length > 0 && (
                    <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-xl border border-white/10 shadow-inner">
                      <span className="text-xs font-black text-gray-400 pl-2 pr-1">{t('스킨')}</span>
                      <div className="relative">
                        <button
                          onClick={() => setIsSkinDropdownOpen(!isSkinDropdownOpen)}
                          className={`flex items-center justify-between min-w-[140px] px-4 py-1 rounded-lg text-xs font-black transition bg-brand-primary ${lightText ? 'text-gray-900' : 'text-white'} shadow-lg hover:scale-[1.02] active:scale-[0.98]`}
                          style={{ backgroundColor: theme.primary, color: textOn(theme.primary) }}
                        >
                          <span className="truncate max-w-[100px]">{selectedSkinIndex === 0 ? t('기본') : t(char.skins[selectedSkinIndex - 1])}</span>
                          <ChevronDown size={14} className={`ml-2 flex-shrink-0 transition-transform ${isSkinDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isSkinDropdownOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsSkinDropdownOpen(false)} />
                            <div className="absolute top-full left-0 mt-2 w-max min-w-full bg-[#121212] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col py-1 backdrop-blur-xl">
                              <button
                                onClick={() => { setSelectedSkinIndex(0); setIsSkinDropdownOpen(false); }}
                                className={`px-4 py-2.5 text-xs font-black text-left transition ${selectedSkinIndex === 0 ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                              >
                                {t('기본')}
                              </button>
                              {char.skins.map((skinName: string, idx: number) => (
                                <button
                                  key={idx}
                                  onClick={() => { setSelectedSkinIndex(idx + 1); setIsSkinDropdownOpen(false); }}
                                  className={`px-4 py-2.5 text-xs font-black text-left transition ${selectedSkinIndex === idx + 1 ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                                >
                                  {t(skinName)}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          }
          profile={
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                <MetadataCard label={t("이능력 속성")} value={t(char.attribute)} icon={<Zap size={20} />} theme={theme} />
                <MetadataCard label={t("아크")} value={t(char.arc)} icon={<Compass size={20} />} theme={theme} />
                <MetadataCard label={t("소속")} value={t(char.affiliation || '알 수 없음')} icon={<MapPin size={20} />} theme={theme} />
                <MetadataCard label={t("계약")} value={t(char.contract || '알 수 없음')} icon={<Book size={20} />} theme={theme} />
                <MetadataCard label={t("생일")} value={t(char.birthday || '알 수 없음')} icon={<Calendar size={20} />} theme={theme} />
                <MetadataCard label={t("전투 포지션")} value={char.roles && char.roles.length > 0 ? char.roles.map((r: string) => t(r)).join(', ') : t('알 수 없음')} icon={<Swords size={20} />} theme={theme} />
              </div>
              <div className="whitespace-pre-line text-base leading-relaxed text-gray-300">
                {t(char.autoDescription || char.briefInfo || char.brief || '프로필 정보가 등록되지 않았습니다.')}
              </div>
              {char.voiceActors && (
                <div className="space-y-4 rounded-2xl border border-white/10 bg-[#121212] p-5">
                  <div className="flex items-center gap-3">
                    <Globe size={18} className="text-gray-500" />
                    <h3 className="text-sm font-black text-white">{t("성우 정보 리스트")}</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {char.voiceActors.split('/').map((n: string, i: number) => (
                      <div key={i} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-4">
                        <div className="flex items-center gap-3">
                          <Flag code={['kr', 'us', 'cn', 'jp'][i] || 'un'} />
                          <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest">{['KR', 'EN', 'CN', 'JP'][i]}</span>
                        </div>
                        <span className="text-lg font-black text-gray-200">{t(n.trim())}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          }
          sections={detailSections}
        >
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
                gameId={gameId || 'nte'}
              />
            </Suspense>
          </DeferredSection>
        </section>
        </CharacterDetailLayout>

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

const MetadataCard: React.FC<{ 
  label: string; 
  value: string; 
  icon: React.ReactNode; 
  theme: { primary: string } 
}> = ({ label, value, icon, theme }) => (
  <div className="rounded-2xl border border-white/10 bg-[#121212] p-6 transition-colors hover:bg-[#171717]">
    <div className="flex items-center gap-3 mb-4">
      <div className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400" style={{ color: readableTextColor(theme.primary) }}>
        {icon}
      </div>
      <span className="text-xs font-bold text-gray-400">{label}</span>
    </div>
    <div className="text-xl font-black tracking-tight text-white">{value}</div>
  </div>
);

const StatCard: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="space-y-4 group">
    <div className="text-[11px] font-black text-gray-400 uppercase tracking-widest group-hover:text-gray-400 transition-colors">{label}</div>
    <div className="text-3xl font-black tabular-nums text-white group-hover:text-brand-accent transition">{value}</div>
  </div>
);

export default CharacterDetailNTE;
