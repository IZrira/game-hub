import { renderLocationFieldNotes } from '../aniimo-hub/data/locationFieldNotes.js';
import fs from 'fs';
import { loadAllNotices } from './lib/notices.js';
import { richText as richTextWith } from './lib/rich-text.js';
import { loadAniimoCatalog } from './lib/aniimo-catalog.js';
import { getWaveLocations, aniimoLocationPath, waveLocationSlug } from './lib/aniimo-locations.js';
import { sanitizePublicGuideData, sanitizePublicHsrGuideData } from './lib/public-guide-links.js';
import { attachNteGuideAnalysis, renderNteGuideAnalysis } from './lib/nte-guide-analysis.js';
import { generateNtePartyBody, validateNteParties } from './lib/nte-party-prerender.js';
import { NTE_PARTY_SEO } from '../common-hub/data/ntePartySeo.js';
import { getWwWeaponSeo } from '../common-hub/utils/wwWeaponSeo.js';
import { getWwCharacterSeo } from '../common-hub/utils/wwCharacterSeo.js';
import { getNteCharacterSeo } from '../common-hub/utils/nteCharacterSeo.js';
import { getHsrCharacterSeo, getHsrGuideSeo, getWwGuideSeo } from '../common-hub/utils/guideSeo.js';
import { getNoticeDescription } from '../common-hub/utils/noticeSeo.js';
import {
  PAGE_DESCRIPTIONS, aniimoCharacterDescription, aniimoCharactersDescription, aniimoHubDescription,
  aniimoLocationDescription, aniimoLocationsDescription, guideListDescription, hsrHubDescription,
  hsrLightconeDescription, hsrOrnamentDescription, hsrRelicDescription, nteArcDescription,
  nteHubDescription, wwEchoDescription, wwHubDescription,
  PAGE_TITLES, aniimoLocationsTitle, hsrLightconeTitle, hsrOrnamentTitle, hsrRelicTitle,
  noticeTitle, nteArcTitle, wwEchoTitle,
} from '../common-hub/utils/pageSeo.js';
import { generatePartyListBody, generateTierListBody } from './lib/hub-list-prerender.js';
import { serializeJsonLd } from '../common-hub/utils/serializeJsonLd.js';
import { hasPublishableText } from '../common-hub/utils/placeholderText.js';
import { formatGuideBasis, GUIDE_REVIEW_POLICY } from '../common-hub/utils/guideVerification.js';
import { loadEquipmentRecommendations } from './lib/equipment-recommendations.js';
import { getRecommendations } from '../common-hub/utils/equipmentRecommendations.js';
import { regionSummaryParagraphs, summarizeRegion } from '../aniimo-hub/utils/regionSummary.js';
import { getAzurPrerender } from './lib/azur-prerender.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const WW_CHAR_DIR = path.join(ROOT_DIR, 'ww-hub', 'data', 'characters', 'ww');
// Use the same already-generated local records as the app; no remote sync.
const wwRuntimeCharacters = new Map(JSON.parse(fs.readFileSync(
  path.join(ROOT_DIR, 'ww-hub', 'data', 'generated', 'characters.json'), 'utf8'
)).map(character => [character.id, character]));
const HSR_CHAR_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'characters', 'hsr');
const WEAPONS_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'weapons.ts');
const NOTION_DATA_FILE = path.join(ROOT_DIR, 'common-hub', 'data', 'notion-data.json');
const SITEMAP_FILE = path.join(PUBLIC_DIR, 'sitemap.xml');
const ANIIMO_DATA_FILE = path.join(ROOT_DIR, 'aniimo-hub', 'data', 'aniimo.json');
const ANIIMO_PARTIES_FILE = path.join(ROOT_DIR, 'aniimo-hub', 'data', 'parties.json');
const GUIDE_ARTICLES_FILE = path.join(ROOT_DIR, 'common-hub', 'data', 'guideArticles.json');
const GUIDE_LANDING_FILE = path.join(ROOT_DIR, 'common-hub', 'data', 'guideLanding.json');

const HSR_GUIDE_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'guides');
const HSR_PARTY_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'generated', 'parties.json');
const HSR_LIGHTCONE_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'lightcones');
const HSR_RELICS_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'relics.ts');
const HSR_ORNAMENTS_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'ornaments.ts');
const WW_GUIDE_ANALYSIS_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'guide-analysis.json');
const WW_GUIDE_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'guides.ts');
const WW_PARTY_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'generated', 'parties.json');
const HSR_TIER_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'generated', 'tiers.json');
const WW_TIER_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'generated', 'tiers.json');
// Same order and names as HSR_TIER_CATEGORIES (hsr-hub/data/tiers.ts) and WW_TIER_CATEGORIES (ww-hub/data/tiers.ts).
const HSR_TIER_CATEGORIES = [
  { id: 'chaos', name: '혼돈 12층', description: '와류 반영 O' },
  { id: 'fiction', name: '허구 이야기', description: '범위 공격 메타' },
  { id: 'shadow', name: '종말', description: '종말의 환영' },
  { id: 'divergent', name: '이상 중재', description: '차분화 우주' },
];
const WW_TIER_CATEGORIES = [
  { id: 'tower', name: '역경의 탑', description: '심층 구역 기준' },
  { id: 'illusive', name: '죽음의 노래와 바닷속 폐허', description: '로그라이크 컨텐츠' },
];
const NTE_PARTY_FILE = path.join(ROOT_DIR, 'nte-hub', 'data', 'generated', 'parties.json');

const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const BASE_URL = 'https://riragamehub.com';
const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';
const prerenderedRoutes = new Set();
const globalHsrNameToIdMap = new Map();
const globalWwNameToIdMap = new Map();
let globalSitemapRouteSet = new Set();

function initGlobalCharacterMaps() {
  const hsrIds = getCharacterIds(HSR_CHAR_DIR);
  hsrIds.forEach(id => {
    const meta = parseHsrCharacter(id);
    let name = hsrKoData[`character.${id}.name`] || meta?.name || id;
    if (name.startsWith('character.')) name = meta?.folderName || id;
    globalHsrNameToIdMap.set(id, id);
    if (meta?.name) globalHsrNameToIdMap.set(meta.name.trim(), id);
    if (meta?.folderName) globalHsrNameToIdMap.set(meta.folderName.trim(), id);
    if (name) globalHsrNameToIdMap.set(name.trim(), id);
  });

  const wwIds = getCharacterIds(WW_CHAR_DIR);
  wwIds.forEach(id => {
    const meta = parseWwCharacter(id);
    let name = wwKoData[`character.${id}.name`] || meta?.name || id;
    if (name.startsWith('character.')) name = meta?.folderName || id;
    globalWwNameToIdMap.set(id, id);
    if (meta?.name) globalWwNameToIdMap.set(meta.name.trim(), id);
    if (meta?.folderName) globalWwNameToIdMap.set(meta.folderName.trim(), id);
    if (name) globalWwNameToIdMap.set(name.trim(), id);
  });
}

const OFFICIAL_ANIIMO_HABITATS = [
  '붓꽃 바다',
  '구름 초원',
  '스테플 숲',
  '로즈타워 숲',
  '늑대이빨 능선',
  '청석 대지',
  '뇌전의 숲',
  '설산기슭 초원',
  '고래첨벙 해안',
  '붉은바위 고지',
  '안개숲',
  '갈매기 만',
  '조화의 언덕',
  '바다끝 구름'
];

const OFFICIAL_HABITAT_TARGETS = {
  '붓꽃 바다': 17,
  '구름 초원': 16,
  '스테플 숲': 14,
  '로즈타워 숲': 12,
  '늑대이빨 능선': 18,
  '청석 대지': 15,
  '뇌전의 숲': 16,
  '설산기슭 초원': 16,
  '고래첨벙 해안': 19,
  '붉은바위 고지': 22,
  '안개숲': 13,
  '갈매기 만': 13,
  '조화의 언덕': 10,
  '바다끝 구름': 16
};

// ---------------------------------------------------------------------
// Helper Functions (Adopted from generate-sitemap.js)
// ---------------------------------------------------------------------

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Escaped multi-line text without raw Markdown marks (see lib/rich-text.js).
const richText = str => richTextWith(str, escapeHtml);

// HSR·WW analysis item reasons, matching the "장비 선택 근거" section of the app.
function renderGuideGearReasons(gear) {
  if (!Array.isArray(gear) || gear.length === 0) return '';
  return `<h3>장비 선택 근거</h3>\n<ul>\n${gear.map(item => `<li>${escapeHtml(item.name)}${item.note ? ` (${escapeHtml(item.note)})` : ''}: ${escapeHtml(item.reason)}</li>`).join('\n')}\n</ul>\n`;
}

function encodeAssetPath(str) {
  return encodeURIComponent(str)
    .replace(/%20/g, '%20')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
}

function getCharacterIds(directory) {
  try {
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory)
      .filter(file => file.endsWith('.ts'))
      .map(file => file.replace('.ts', ''));
  } catch (error) {
    return [];
  }
}

function parseHsrCharacter(id) {
  try {
    const filePath = path.join(HSR_CHAR_DIR, `${id}.ts`);
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf8');
    const folderNameMatch = content.match(/folderName:\s*["'](.*?)["']/);
    const nameMatch = content.match(/name:\s*["'](.*?)["']/);
    const attributeMatch = content.match(/attribute:\s*["'](.*?)["']/);
    const pathMatch = content.match(/path:\s*["'](.*?)["']/);
    const rarityMatch = content.match(/rarity:\s*(\d+)/);
    const briefInfoMatch = content.match(/briefInfo:\s*["']([\s\S]*?)["']\s*,/);
    const isTrailblazer = content.includes('isTrailblazer: true') || id.startsWith('trailblazer_');

    let fullChar = null;
    try {
      let code = content.replace(/import\s+[\s\S]*?;/g, '');
      code = code.replace(/const\s+\w+:\s*Character\s*=\s*/, 'return ');
      code = code.replace(/export\s+default\s+\w+;?/, '');
      const mockBaseStats = (hp, atk, def, speed = 100, taunt = 100, energy = 100) => ({
        lv1: { '기초 HP': hp[0], '기초 공격력': atk[0], '기초 방어력': def[0] },
        lv80: { '기초 HP': hp[hp.length - 1], '기초 공격력': atk[atk.length - 1], '기초 방어력': def[def.length - 1] },
        speed, taunt, energy
      });
      const mockMaterial = (name, count, rarity) => ({ name, count, rarity });
      // Same signature as hsr-hub/data/dataFactory.ts createSkill.
      const mockSkill = (name, tag, energyRegen, toughnessDMG, spRecovery, description, icon) => ({ name, tag, description, icon });
      fullChar = new Function('createHsrBaseStats', 'createMaterial', 'createSkill', code)(mockBaseStats, mockMaterial, mockSkill);
    } catch (e) {}

    // Some characters keep translation keys in their data (the app resolves them with i18n).
    const text = value => hsrText(typeof value === 'string' && Object.hasOwn(hsrKoData, value) ? hsrKoData[value] : value);
    const localize = list => (list || []).map(item => ({ ...item, name: text(item.name), description: text(item.description) }));
    // The regex reads the raw source string, so turn escaped "\n" back into line breaks.
    const briefInfo = briefInfoMatch ? briefInfoMatch[1].replace(/\\n/g, '\n') : fullChar?.briefInfo || null;

    return {
      id,
      folderName: folderNameMatch ? folderNameMatch[1] : fullChar?.folderName || null,
      name: nameMatch ? nameMatch[1] : fullChar?.name || null,
      attribute: attributeMatch ? attributeMatch[1] : fullChar?.attribute || null,
      path: pathMatch ? pathMatch[1] : fullChar?.path || null,
      rarity: rarityMatch ? parseInt(rarityMatch[1], 10) : fullChar?.rarity || 5,
      briefInfo: briefInfo ? text(briefInfo) : null,
      isTrailblazer,
      baseStats: fullChar?.baseStats,
      skills: localize(fullChar?.skills),
      additionalAbilities: localize(fullChar?.additionalAbilities),
      eidolons: localize(fullChar?.eidolons),
      materials_v2: fullChar?.materials_v2
    };
  } catch (error) {
    return null;
  }
}

function parseWwCharacter(id) {
  const runtimeCharacter = wwRuntimeCharacters.get(id);
  if (runtimeCharacter) return runtimeCharacter;
  try {
    const filePath = path.join(WW_CHAR_DIR, `${id}.ts`);
    if (!fs.existsSync(filePath)) return null;
    let content = fs.readFileSync(filePath, 'utf8');
    const folderNameMatch = content.match(/folderName:\s*["'](.*?)["']/);
    const nameMatch = content.match(/name:\s*["'](.*?)["']/);
    const isRover = content.includes('isRover: true') || id.startsWith('rover_');
    const attributeMatch = content.match(/attribute:\s*["'](.*?)["']/);
    const weaponTypeMatch = content.match(/weaponType:\s*["'](.*?)["']/);
    const rarityMatch = content.match(/rarity:\s*(\d+)/);
    const briefInfoMatch = content.match(/briefInfo:\s*["']([\s\S]*?)["']\s*,/);

    let fullChar = null;
    try {
      let code = content.replace(/import\s+[\s\S]*?;/g, '');
      code = code.replace(/const\s+\w+:\s*WuwaCharacter\s*=\s*/, 'return ');
      code = code.replace(/export\s+default\s+\w+;?/, '');
      const mockBaseStats = (hp, atk, def) => ({
        lv1: { '기초 HP': hp[0], '기초 공격력': atk[0], '기초 방어력': def[0] },
        lv90: { '기초 HP': hp[hp.length - 1], '기초 공격력': atk[atk.length - 1], '기초 방어력': def[def.length - 1] }
      });
      const mockMaterial = (name, count, rarity) => ({ name, count, rarity });
      const mockSkill = (name, tag, description, icon) => ({ name, tag, description, icon });
      fullChar = new Function('createWwBaseStats', 'createMaterial', 'createWwSkill', code)(mockBaseStats, mockMaterial, mockSkill);
    } catch (e) {}

    return {
      id,
      folderName: folderNameMatch ? folderNameMatch[1] : fullChar?.folderName || null,
      name: nameMatch ? nameMatch[1] : fullChar?.name || null,
      isRover,
      attribute: attributeMatch ? attributeMatch[1] : fullChar?.attribute || '기류',
      weaponType: weaponTypeMatch ? weaponTypeMatch[1] : fullChar?.weaponType || null,
      rarity: rarityMatch ? parseInt(rarityMatch[1], 10) : fullChar?.rarity || 5,
      briefInfo: briefInfoMatch ? briefInfoMatch[1] : fullChar?.briefInfo || null,
      baseStats: fullChar?.baseStats,
      skills: fullChar?.skills || [],
      additionalAbilities: fullChar?.additionalAbilities || [],
      eidolons: fullChar?.eidolons || [],
      materials_v2: fullChar?.materials_v2
    };
  } catch (error) {
    return null;
  }
}

function getWwWeapons() {
  const weapons = [];
  try {
    if (!fs.existsSync(WEAPONS_FILE)) return weapons;
    const content = fs.readFileSync(WEAPONS_FILE, 'utf8');
    const weaponRegex = /(?:id|id\s*):\s*["'](wp-[^"']+)["']\s*,\s*(?:name|name\s*):\s*["']([^"']+)["']/g;
    let match;
    while ((match = weaponRegex.exec(content)) !== null) {
      weapons.push({ id: match[1], name: match[2] });
    }
  } catch (error) {}
  return weapons;
}

function getNotionData() {
  try {
    if (!fs.existsSync(NOTION_DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(NOTION_DATA_FILE, 'utf8')) || [];
  } catch (error) {
    return [];
  }
}

function getHsrCharacterImageUrl(charData) {
  if (!charData) return `${BASE_URL}/assets/brand/rira-fox.webp`;
  if (charData.isTrailblazer) return `${CDN_URL}/hsr%20images/%EC%BA%90%EB%A6%AD%ED%84%B0/%EA%B0%9C%EC%B2%99%EC%9E%90/art01.webp`;
  const folder = charData.folderName || charData.name || charData.id;
  return `${CDN_URL}/hsr%20images/%EC%BA%90%EB%A6%AD%ED%84%B0/${encodeAssetPath(folder)}/art01.webp`;
}

function getWwCharacterImageUrl(charData) {
  if (!charData) return `${BASE_URL}/assets/brand/rira-fox.webp`;
  if (charData.isRover) {
    const folderName = charData.folderName || `방랑자 · ${charData.attribute}`;
    return `${CDN_URL}/ww%20images/skills/${encodeAssetPath(folderName)}/${encodeAssetPath(folderName)}%28%EC%95%AC%29.webp`;
  }
  const folder = charData.folderName || charData.name || charData.id;
  return `${CDN_URL}/ww%20images/skills/${encodeAssetPath(folder)}/${encodeAssetPath(folder)}.webp`;
}

// ---------------------------------------------------------------------
// TS Data Parsing Helpers
// ---------------------------------------------------------------------

function extractNameArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map(item => {
    if (typeof item === 'string') return item.trim();
    if (item && typeof item === 'object' && item.name) return item.name.trim();
    return String(item).trim();
  }).filter(Boolean);
}

function formatTargetStats(targetStats) {
  if (!Array.isArray(targetStats)) return [];
  return targetStats.map(ts => {
    if (!ts) return null;
    if (typeof ts === 'string') return ts;
    if (ts.label) return `${ts.label} ${ts.value || ''}`.trim();
    return null;
  }).filter(Boolean);
}

function formatHsrMainStats(mainStats) {
  if (!mainStats || typeof mainStats !== 'object') return '';
  const parts = [];
  const getVal = (val) => {
    if (!val) return '';
    if (typeof val === 'string') return val.replace(/\n/g, ' ').trim();
    if (typeof val === 'object' && val.value) return String(val.value).replace(/\n/g, ' ').trim();
    return '';
  };
  const body = getVal(mainStats.body);
  const boots = getVal(mainStats.boots);
  const sphere = getVal(mainStats.sphere);
  const rope = getVal(mainStats.rope);

  if (body) parts.push(`바디(${body})`);
  if (boots) parts.push(`신발(${boots})`);
  if (sphere) parts.push(`차원구(${sphere})`);
  if (rope) parts.push(`연결 끈(${rope})`);
  return parts.join(', ');
}

function formatWwMainStats(mainStats) {
  if (!Array.isArray(mainStats) || mainStats.length === 0) return '';
  return mainStats.map(ms => {
    if (!ms) return null;
    const cost = ms.cost ? `${ms.cost}코스트` : '';
    const statsStr = Array.isArray(ms.stats) ? ms.stats.join('/') : (ms.stats || '');
    return `${cost} ${statsStr}`.trim();
  }).filter(Boolean).join(', ');
}

function loadHsrGuidesMap() {
  const map = new Map();
  try {
    if (!fs.existsSync(HSR_GUIDE_DIR)) return map;
    const files = fs.readdirSync(HSR_GUIDE_DIR).filter(f => f.endsWith('.ts') && f !== 'index.ts');
    files.forEach(file => {
      try {
        const filePath = path.join(HSR_GUIDE_DIR, file);
        let content = fs.readFileSync(filePath, 'utf8');
        content = content.replace(/import\s+[\s\S]*?;/g, '');
        content = content.replace(/export\s+interface\s+[\s\S]*?\n\}/g, '');
        content = content.replace(/interface\s+[\s\S]*?\n\}/g, '');
        content = content.replace(/:\s*CharacterGuide\s*=/g, ' =');
        content = content.replace(/export\s+const\s+([^\s=:]+)\s*=\s*/, 'const $1 = ');

        const match = content.match(/const\s+([^\s=:]+)\s*=\s*([\s\S]+?);?\s*$/);
        if (match && match[2]) {
          const obj = sanitizePublicHsrGuideData(new Function('return ' + match[2])());
          if (obj && obj.characterName) {
            map.set(obj.characterName.trim(), obj);
            map.set(file.replace('.ts', '').trim(), obj);
          }
        }
      } catch (err) {}
    });
  } catch (e) {}
  return map;
}

// Tier and party snapshots of the admin DB, written by `npm run generate:content-snapshots`.
function loadPartySnapshot(file) {
  try {
    const parties = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parties) ? parties : [];
  } catch (e) {
    return [];
  }
}

function loadHsrPartiesList() {
  return loadPartySnapshot(HSR_PARTY_FILE);
}

function loadWwGuidesMap() {
  const map = new Map();
  try {
    // Notion 연동 가이드 로드
    const notionData = getNotionData();
    notionData.forEach(item => {
      if (item.dbSource === 'ww_guides') {
        const publicGuide = sanitizePublicGuideData(item);
        if (item.id) map.set(item.id.trim(), publicGuide);
        if (item.name) map.set(item.name.trim(), publicGuide);
      }
    });
  } catch (e) {}
  return map;
}

function loadWwPartiesList() {
  return loadPartySnapshot(WW_PARTY_FILE);
}

function loadTierSnapshot(file) {
  try {
    const tiers = JSON.parse(fs.readFileSync(file, 'utf8'));
    return tiers && typeof tiers === 'object' && !Array.isArray(tiers) ? tiers : {};
  } catch (e) {
    return {};
  }
}

// Character name → published character route, or null.
function hubCharacterRoute(gameId, name) {
  const map = gameId === 'hsr' ? globalHsrNameToIdMap : globalWwNameToIdMap;
  const id = map.get(name);
  const route = id ? `/gallery/${gameId}/character/${id}` : null;
  return route && globalSitemapRouteSet.has(route) ? route : null;
}

function loadHsrRelics() {
  try {
    if (!fs.existsSync(HSR_RELICS_FILE)) return [];
    let content = fs.readFileSync(HSR_RELICS_FILE, 'utf8');
    content = content.replace(/export\s+const\s+RELIC_DATA\s*=\s*/, 'return ');
    content = content.replace(/export\s+default\s+RELIC_DATA;?/, '');
    return new Function(content)() || [];
  } catch (e) {
    return [];
  }
}

function loadHsrOrnaments() {
  try {
    if (!fs.existsSync(HSR_ORNAMENTS_FILE)) return [];
    let content = fs.readFileSync(HSR_ORNAMENTS_FILE, 'utf8');
    content = content.replace(/export\s+type\s+[\s\S]*?;/g, '');
    content = content.replace(/export\s+interface\s+[\s\S]*?\n\}/g, '');
    content = content.replace(/export\s+const\s+ORNAMENT_DATA:\s*Ornament\[\]\s*=\s*/, 'return ');
    return new Function(content)() || [];
  } catch (e) {
    return [];
  }
}

function loadHsrLightcones() {
  try {
    if (!fs.existsSync(HSR_LIGHTCONE_DIR)) return [];
    const files = fs.readdirSync(HSR_LIGHTCONE_DIR).filter(f => f.endsWith('.ts') && !['index.ts', 'dataFactory.ts'].includes(f));
    const allLcs = [];
    files.forEach(file => {
      try {
        let content = fs.readFileSync(path.join(HSR_LIGHTCONE_DIR, file), 'utf8');
        content = content.replace(/import\s+[\s\S]*?;/g, '');
        content = content.replace(/export\s+const\s+\w+:\s*HsrLightCone\[\]\s*=\s*/, 'return ');
        const fn = new Function('createDetailedBaseStats', 'createMaterial', content);
        const mockDetailedStats = (hp, atk, def) => ({
          hp: Array.isArray(hp) ? hp[hp.length - 1] : hp,
          atk: Array.isArray(atk) ? atk[atk.length - 1] : atk,
          def: Array.isArray(def) ? def[def.length - 1] : def
        });
        const mockMaterial = (name, count, rarity) => ({ name, count, rarity });
        const list = fn(mockDetailedStats, mockMaterial);
        if (Array.isArray(list)) allLcs.push(...list);
      } catch (err) {}
    });
    return allLcs;
  } catch (e) {
    return [];
  }
}

function buildHsrEquipmentToCharactersMap(hsrGuidesMap) {
  const lightConeToChars = new Map();
  const relicToChars = new Map();
  const ornamentToChars = new Map();

  const charNameToIdMap = new Map();
  const hsrIds = getCharacterIds(HSR_CHAR_DIR);
  hsrIds.forEach(id => {
    const meta = parseHsrCharacter(id);
    if (meta) {
      if (meta.name) charNameToIdMap.set(meta.name.trim(), id);
      if (meta.folderName) charNameToIdMap.set(meta.folderName.trim(), id);
    }
    charNameToIdMap.set(id, id);
  });

  hsrGuidesMap.forEach((g) => {
    const charName = g.characterName || '';
    const charId = charNameToIdMap.get(charName) || charNameToIdMap.get(g.name) || charName;
    if (!charId) return;

    // Lightcones
    const lightCones = [
      ...(Array.isArray(g.bestLightCones) ? g.bestLightCones : []),
      ...(Array.isArray(g.variants?.[0]?.bestLightCones) ? g.variants[0].bestLightCones : [])
    ];
    lightCones.forEach((lc, idx) => {
      const lcName = typeof lc === 'string' ? lc.trim() : lc?.name?.trim();
      const lcNote = typeof lc === 'object' ? lc?.note : '';
      if (lcName) {
        if (!lightConeToChars.has(lcName)) lightConeToChars.set(lcName, []);
        const list = lightConeToChars.get(lcName);
        if (!list.some(item => item.charId === charId)) {
          list.push({ charId, charName: charName || charId, rank: idx + 1, note: lcNote });
        }
      }
    });

    // Relics
    const relics = [
      ...(Array.isArray(g.bestRelics) ? g.bestRelics : []),
      ...(Array.isArray(g.variants?.[0]?.bestRelics) ? g.variants[0].bestRelics : [])
    ];
    relics.forEach(r => {
      const rName = typeof r === 'string' ? r.trim() : r?.name?.trim();
      const rNote = typeof r === 'object' ? r?.note : '';
      if (rName) {
        if (!relicToChars.has(rName)) relicToChars.set(rName, []);
        const list = relicToChars.get(rName);
        if (!list.some(item => item.charId === charId)) {
          list.push({ charId, charName: charName || charId, note: rNote });
        }
      }
    });

    // Ornaments
    const ornaments = [
      ...(Array.isArray(g.bestOrnaments) ? g.bestOrnaments : []),
      ...(Array.isArray(g.variants?.[0]?.bestOrnaments) ? g.variants[0].bestOrnaments : [])
    ];
    ornaments.forEach(o => {
      const oName = typeof o === 'string' ? o.trim() : o?.name?.trim();
      const oNote = typeof o === 'object' ? o?.note : '';
      if (oName) {
        if (!ornamentToChars.has(oName)) ornamentToChars.set(oName, []);
        const list = ornamentToChars.get(oName);
        if (!list.some(item => item.charId === charId)) {
          list.push({ charId, charName: charName || charId, note: oNote });
        }
      }
    });
  });

  return { lightConeToChars, relicToChars, ornamentToChars };
}

function buildWwWeaponToCharactersMap() {
  const weaponToChars = new Map();
  const notionData = getNotionData();
  notionData.forEach(item => {
    if (item.dbSource === 'ww_guides' && Array.isArray(item.weapons)) {
      const charId = item.id || item.name;
      const charName = item.name || item.id;
      item.weapons.forEach(w => {
        let wName = (typeof w === 'string' ? w : w?.name || '').trim();
        let wNote = typeof w === 'object' ? w?.note : '';
        if (!wNote && (wName.includes(':') || wName.includes('：'))) {
          const parts = wName.split(/[:：]/);
          wName = parts[0].trim();
          wNote = parts.slice(1).join(':').trim();
        }
        if (wName) {
          if (!weaponToChars.has(wName)) weaponToChars.set(wName, []);
          const list = weaponToChars.get(wName);
          if (!list.some(c => c.charId === charId)) {
            list.push({ charId, charName, rank: typeof w === 'object' ? w.rank : undefined, note: wNote });
          }
        }
      });
    }
  });
  return weaponToChars;
}

function getHsrPartiesForCharacter(charName, id, allParties) {
  const matched = [];
  if (!allParties || !Array.isArray(allParties)) return matched;

  allParties.forEach(p => {
    if (!p) return;
    const isMainDps = p.mainDPS === charName;
    const hasMember = Array.isArray(p.members) && p.members.some(m => m && (m.name === charName || (m.id && m.id.includes(id))));
    const hasTag = Array.isArray(p.tags) && p.tags.includes(charName);

    if (isMainDps || hasMember || hasTag) {
      const memberNames = (p.members || []).map(m => m.name).filter(Boolean);
      matched.push({
        name: p.name || '추천 파티',
        description: p.description || '',
        members: memberNames
      });
    }
  });
  return matched;
}

function getWwPartiesForCharacter(id, charName, allParties) {
  const matched = [];
  if (!allParties || !Array.isArray(allParties)) return matched;

  allParties.forEach(p => {
    if (!p) return;
    const hasMember = Array.isArray(p.members) && p.members.some(m => m && (m.id === id || m.name === charName));

    if (hasMember) {
      const memberNames = (p.members || []).map(m => m.name).filter(Boolean);
      matched.push({
        name: p.name || '추천 파티',
        description: p.description || '',
        members: memberNames
      });
    }
  });
  return matched;
}

// ---------------------------------------------------------------------
// Narrative Synthesis Generator
// ---------------------------------------------------------------------

function buildProfileParagraph(d) {
  return `  <p class="summary-profile"><strong>캐릭터 분류:</strong> ${escapeHtml(d.name)} · ${escapeHtml(d.gameName)} · ${escapeHtml(d.rarityStr)}${escapeHtml(d.attributeStr)}${escapeHtml(d.typeStr)}</p>`;
}

function buildEquipmentParagraph(d) {
  let parts = [];
  if (d.bestGear && d.bestGear.length > 0) {
    const gearText = d.bestGear.slice(0, 2).map(escapeHtml).join(', ');
    let subText = (d.subGear && d.subGear.length > 0) ? ` / 보조 장비: ${d.subGear.slice(0, 2).map(escapeHtml).join(', ')}` : '';
    parts.push(`추천 세트: ${gearText}${subText}.`);
  }

  if (d.bestWeapons && d.bestWeapons.length > 0) {
    const weaponText = d.bestWeapons.slice(0, 2).map(escapeHtml).join(', ');
    parts.push(`추천 장비 순위: ${weaponText}. 세부 조건과 대안은 아래 추천 목록을 확인하세요.`);
  }

  return parts.length ? `  <p class="summary-equipment"><strong>추천 장비:</strong> ${parts.join(' ')}</p>` : '';
}

function buildStatsParagraph(d) {
  let parts = [];
  if (d.targetStats && d.targetStats.length > 0) {
    const targetText = d.targetStats.slice(0, 3).map(escapeHtml).join(', ');
    parts.push(`목표 수치: ${targetText}.`);
  }

  if (d.mainStatsStr) {
    parts.push(`주요 부위 주옵션으로는 ${escapeHtml(d.mainStatsStr)} 세팅이 추천됩니다.`);
  }

  if (d.subStats && d.subStats.length > 0) {
    const subText = d.subStats.slice(0, 4).map(escapeHtml).join(', ');
    parts.push(`우선 유효 부옵션으로는 ${subText} 순으로 옵션을 확보하는 것이 좋습니다.`);
  }

  return parts.length ? `  <p class="summary-stats"><strong>목표 스탯 &amp; 옵션 우선순위:</strong> ${parts.join(' ')}</p>` : '';
}

function buildSynergyParagraph(d) {
  let parts = [];
  if (d.parties && d.parties.length > 0) {
    const p = d.parties[0];
    const partyName = escapeHtml(p.name);
    const memberText = p.members.map(escapeHtml).join(', ');
    parts.push(`추천 파티: ${partyName} (${memberText}).`);
  } else if (d.synergyChars && d.synergyChars.length > 0) {
    const synText = d.synergyChars.slice(0, 4).map(escapeHtml).join(', ');
    parts.push(`추천 파티원: ${synText}.`);
  }

  return parts.length ? `  <p class="summary-synergy"><strong>추천 파티:</strong> ${parts.join(' ')}</p>` : '';
}

// heading: NTE character pages are the character reference (search recovery D2)
// and their summary holds only the profile, so they pass "캐릭터 요약".
function generateNarrativeSummaryHtml(data, heading = '세팅 요약') {
  return `<section class="narrative-analysis-summary" style="margin-bottom: 24px; padding: 16px; background: rgba(255,255,255,0.05); border-radius: 8px;">\n` +
    `  <h2>${heading}</h2>\n` +
    `${buildProfileParagraph(data)}\n` +
    `${buildEquipmentParagraph(data)}\n` +
    `${buildStatsParagraph(data)}\n` +
    `${buildSynergyParagraph(data)}\n` +
    `</section>\n`;
}

// ---------------------------------------------------------------------
// Blog Data Parsing
// ---------------------------------------------------------------------
function getBlogPosts() {
  const filePath = path.join(ROOT_DIR, 'common-hub', 'data', 'blogData.ts');
  if (!fs.existsSync(filePath)) return [];
  const content = fs.readFileSync(filePath, 'utf8');
  try {
    const arrayStringMatch = content.match(/export const BLOG_POSTS[^\[]*(\[[\s\S]*\]);/);
    if (arrayStringMatch && arrayStringMatch[1]) {
      const posts = new Function('return ' + arrayStringMatch[1])();
      return posts;
    }
  } catch (e) {
    console.error("Failed to parse blogData.ts", e);
  }
  return [];
}

// ---------------------------------------------------------------------
// Injection Logic
// ---------------------------------------------------------------------

function generateGuideSchema(charName, gameName, routePath, imageUrl) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "홈",
            "item": BASE_URL
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": gameName,
            "item": `${BASE_URL}${routePath.split('/').slice(0, 3).join('/')}`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": `${charName} 공략`,
            "item": `${BASE_URL}${routePath}`
          }
        ]
      },
      {
        "@type": "Article",
        "headline": `${gameName} ${charName} 종결 육성 공략 가이드`,
        "image": imageUrl,
        "author": {
          "@type": "Organization",
          "name": "RIRA Game Archive"
        },
        "publisher": {
          "@type": "Organization",
          "name": "RIRA Game Archive",
          "logo": {
            "@type": "ImageObject",
            "url": `${BASE_URL}/assets/logo.png`
          }
        },
        "description": `${gameName} ${charName}의 추천 무기·광추, 에코·유물 세팅과 목표 스탯 공략.`,
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": `${BASE_URL}${routePath}`
        }
      }
    ]
  };
}

function generateHubSchema(title, description, routePath, imageUrl) {
  const hubNames = {
    '/gallery/hsr': '붕괴: 스타레일',
    '/gallery/ww': '명조: 워더링 웨이브',
    '/gallery/nte': '이환: 네버네스 투 에버네스',
    '/gallery/aniimo': '애니모',
  };
  const hubName = hubNames[routePath];
  if (!hubName) return null;

  const pageUrl = `${BASE_URL}${routePath}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '홈', item: `${BASE_URL}/` },
          { '@type': 'ListItem', position: 2, name: hubName, item: pageUrl },
        ],
      },
      {
        '@type': 'WebPage',
        name: title,
        description,
        image: imageUrl,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        isPartOf: { '@type': 'WebSite', name: 'RIRA ARCHIVE', url: BASE_URL },
      },
    ],
  };
}

function injectMetaAndContent(html, title, description, imageUrl, urlPath, innerContent = '', jsonLdSchema = null) {
  let injected = html;

  // Replace Title
  injected = injected.replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)} | RIRA ARCHIVE</title>`);

  // Replace og:title
  injected = injected.replace(/<meta property="og:title" content=".*?"\s*\/>/, `<meta property="og:title" content="${escapeHtml(title)} | RIRA ARCHIVE" />`);

  // Replace description
  injected = injected.replace(/<meta name="description" content=".*?"\s*\/>/, `<meta name="description" content="${escapeHtml(description)}" />`);

  // Replace og:description
  injected = injected.replace(/<meta property="og:description" content=".*?"\s*\/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`);

  // The SPA shell has no stable canonical, so make every prerendered route explicit.
  injected = injected.replace(/\s*<link\s+rel=["']canonical["'][^>]*>\s*/gi, '\n');

  // Enforce non-trailing slash policy: root remains '/', all other routes strip trailing slash
  const cleanUrlPath = (urlPath.length > 1 && urlPath.endsWith('/'))
    ? urlPath.replace(/\/+$/, '')
    : urlPath;
  const canonicalUrl = cleanUrlPath === '/' ? `${BASE_URL}/` : `${BASE_URL}${cleanUrlPath}`;

  // Inject missing canonical/og/twitter tags and optional JSON-LD schema into <head>
  let extraTags = `
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)} | RIRA ARCHIVE" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
  `;

  if (jsonLdSchema) {
    const json = serializeJsonLd(jsonLdSchema, 2);
    extraTags += `\n    <script type="application/ld+json">\n${json}\n    </script>`;
  }

  injected = injected.replace('</head>', `${extraTags}\n  </head>`);

  // Keep prerendered content inside #root so React replaces it completely on mount.
  if (innerContent) {
    // Tells the app which route this copy belongs to (the SPA fallback page carries the home copy).
    injected = injected.replace('</head>', `    <meta name="rira-prerender-path" content="${escapeHtml(urlPath)}" />\n  </head>`);
    const startMarker = '<!-- PRERENDER_CONTENT_START -->';
    const endMarker = '<!-- PRERENDER_CONTENT_END -->';
    const startIndex = injected.indexOf(startMarker);
    const endIndex = injected.indexOf(endMarker);
    if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
      throw new Error('Prerender content markers are missing or malformed in index.html.');
    }

    const alreadyWrapped = innerContent.includes('prerender-shell');
    const wrappedContent = alreadyWrapped ? innerContent : `
    <div class="prerender-shell" id="prerender-root">
      <div class="prerender-top-shimmer" aria-hidden="true"></div>
      <header class="prerender-header-bar">
        <div class="prerender-brand">
          <span class="prerender-logo-dot"></span>
          <a href="/" class="prerender-brand-name">RIRA GAME HUB</a>
        </div>
      </header>
      <main class="prerender-main">
        ${innerContent}
      </main>
      <footer class="prerender-footer">
        <p>© 2026 Rira Game Hub. All rights reserved.</p>
        <p>
          <a href="/about">About Us</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/tos">Terms of Service</a>
          <a href="/contact">Contact</a>
        </p>
      </footer>
    </div>`;

    injected = `${injected.slice(0, startIndex + startMarker.length)}\n${wrappedContent}\n    ${injected.slice(endIndex)}`;
  }

  return injected;
}

// 도감 항목의 한글 주소를 영어·로마자 주소로(2026-12-02 사용자 결정). 표는 scripts/generate-sitemap.js가 만든다.
const ENTITY_SLUGS = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'common-hub', 'data', 'generated', 'entity-slugs.json'), 'utf8'));
function modernEntityPath(routePath) {
  const [pathOnly, query = ''] = String(routePath).split(/(?=[?#])/);
  let decoded = pathOnly;
  try { decoded = decodeURIComponent(pathOnly); } catch { return routePath; }
  const match = decoded.normalize('NFC').match(/^\/gallery\/([^/]+)\/([^/]+)\/([^/]+)(\/guide)?$/);
  const slug = match && ENTITY_SLUGS[`${match[1]}/${match[2]}`]?.[match[3]];
  return slug ? `/gallery/${match[1]}/${match[2]}/${slug}${match[4] || ''}${query}` : routePath;
}
/** 새 주소(영어·로마자)를 한글 이름 주소로(제목·라벨용). */
const ENTITY_SLUG_REVERSE = Object.fromEntries(Object.entries(ENTITY_SLUGS).map(([kind, names]) => [kind, Object.fromEntries(Object.entries(names).map(([ko, slug]) => [slug, ko]))]));
function koreanEntityPath(route) {
  const match = String(route).match(/^\/gallery\/([^/]+)\/([^/]+)\/([^/?#]+)(.*)$/);
  const ko = match && ENTITY_SLUG_REVERSE[`${match[1]}/${match[2]}`]?.[match[3]];
  return ko ? `/gallery/${match[1]}/${match[2]}/${encodeURIComponent(ko)}${match[4]}` : route;
}
/** 본문 링크(href)의 옛 한글 항목 주소를 새 주소로 바꾼다. */
function modernizeEntityLinks(html) {
  return html.replace(/href="(\/gallery\/[^"]+)"/g, (whole, href) => {
    const next = modernEntityPath(href.replace(/&amp;/g, '&'));
    return next === href ? whole : `href="${escapeHtml(next)}"`;
  });
}

function createPrerenderedPage(routePath, title, description, imageUrl, baseHtml, innerContent = '', jsonLdSchema = null, { noindex = false } = {}) {
  routePath = modernEntityPath(routePath);
  if (innerContent) innerContent = modernizeEntityLinks(innerContent);
  if (jsonLdSchema) jsonLdSchema = JSON.parse(JSON.stringify(jsonLdSchema).replace(/https:\/\/riragamehub\.com(\/gallery\/[^"?#]+)/g, (whole, p) => `${BASE_URL}${modernEntityPath(p)}`));
  // Static hosts resolve percent-encoded URLs to decoded filesystem names.
  // decodeURI preserves reserved characters such as %2F and %3A while decoding
  // Korean names and spaces, which also keeps the path safe on Windows builds.
  const routeSegments = routePath.split('/').filter(Boolean).map(segment => decodeURI(segment));
  const targetDir = path.join(DIST_DIR, ...routeSegments);
  fs.mkdirSync(targetDir, { recursive: true });

  let finalHtml = injectMetaAndContent(baseHtml, title, description, imageUrl, routePath, innerContent, jsonLdSchema);
  if (noindex) {
    // Reachable for visitors, but not offered to search: no canonical, noindex but keep link equity.
    finalHtml = finalHtml
      .replace(/\s*<link\s+rel=["']canonical["'][^>]*>/gi, '')
      .replace('</head>', '    <meta name="robots" content="noindex, follow" />\n  </head>');
  }
  fs.writeFileSync(path.join(targetDir, 'index.html'), finalHtml, 'utf8');

  // Also write [route].html so static clean-url engines can serve the file directly without directory 308 redirect
  if (routeSegments.length > 0) {
    const parentDir = path.join(DIST_DIR, ...routeSegments.slice(0, -1));
    const htmlFileName = `${routeSegments[routeSegments.length - 1]}.html`;
    fs.writeFileSync(path.join(parentDir, htmlFileName), finalHtml, 'utf8');
  }

  prerenderedRoutes.add(routePath);
}

const equipment = loadEquipmentRecommendations();

/** Recommendation list shared by echo and arc pages; links only to routes that exist. */
function generateRecommendedCharactersHtml(heading, recommendations, characterRoute) {
  if (!recommendations.length) return '';
  let html = `<h2>${escapeHtml(heading)}</h2>\n<ul>\n`;
  recommendations.forEach(rc => {
    const rankStr = rc.rank ? `<strong>[${rc.rank}순위]</strong> ` : '';
    const noteStr = rc.note ? `: ${escapeHtml(rc.note)}` : '';
    const route = characterRoute(rc);
    const linkHtml = globalSitemapRouteSet.has(decodeURI(route)) || globalSitemapRouteSet.has(route)
      ? `<a href="${route}">${escapeHtml(rc.charName)} 캐릭터 정보</a>`
      : escapeHtml(rc.charName);
    html += `<li>${rankStr}${linkHtml}${noteStr}</li>\n`;
  });
  return `${html}</ul>\n`;
}

function getNoticeRoutes() {
  return ['/notices', ...loadAllNotices(ROOT_DIR).filter(notice => notice?.id).map(notice => `/notices/${encodeURIComponent(notice.id)}`)];
}

const isNoticeRoute = routePath => routePath === '/notices' || routePath.startsWith('/notices/');

function getSitemapRoutes() {
  const routes = new Set();
  const subSitemaps = [
    'sitemap-main.xml',
    'sitemap-hsr.xml',
    'sitemap-ww.xml',
    'sitemap-nte.xml',
    'sitemap-aniimo.xml',
    'sitemap-azur.xml',
    'sitemap-blog.xml'
  ];

  let foundAny = false;
  for (const file of subSitemaps) {
    const filePath = path.join(PUBLIC_DIR, file);
    if (fs.existsSync(filePath)) {
      foundAny = true;
      const xml = fs.readFileSync(filePath, 'utf8');
      for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
        const url = match[1].replace(/&amp;/g, '&');
        if (url.startsWith(BASE_URL)) {
          routes.add(new URL(url).pathname);
        }
      }
    }
  }

  if (!foundAny && fs.existsSync(SITEMAP_FILE)) {
    const xml = fs.readFileSync(SITEMAP_FILE, 'utf8');
    for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
      const url = match[1].replace(/&amp;/g, '&');
      if (url.startsWith(BASE_URL) && !url.endsWith('.xml')) {
        routes.add(new URL(url).pathname);
      }
    }
  }

  return [...routes];
}

function loadAniimoEvolutionConditions() {
  const filePath = path.join(ROOT_DIR, 'aniimo-hub', 'data', 'evolutionConditions.ts');
  if (!fs.existsSync(filePath)) return { conditions: {}, formConditions: {} };
  const text = fs.readFileSync(filePath, 'utf8');
  const conditions = {};
  const formConditions = {};
  const condMatches = text.matchAll(/['"]([^'"]+)['"]\s*:\s*['"]([^'"]+)['"]/g);
  for (const match of condMatches) {
    const key = match[1];
    const val = match[2];
    if (key.includes(':')) {
      formConditions[key] = val;
    } else {
      conditions[key] = val;
    }
  }
  return { conditions, formConditions };
}

function generateRichAniimoCharacterHtml(item, evolutionData) {
  const STAT_LABEL_MAP = {
    total: '종합 능력치',
    hp: 'HP',
    break: '무력화',
    attack: '공격력',
    magicDefense: '마법 방어',
    physicalDefense: '물리 방어',
    energyRecovery: '에너지 회복'
  };

  const statsList = Object.entries(item.stats || {}).map(([key, value]) => {
    return `<dt>${escapeHtml(STAT_LABEL_MAP[key] || key)}</dt><dd>${escapeHtml(value)}</dd>`;
  }).join('');

  // Evolution Condition info
  const evoCond = (!item.regionId && evolutionData && evolutionData.conditions) ? (evolutionData.conditions[item.number] || '') : '';
  let evoCondHtml = '';
  if (evoCond) {
    const parts = evoCond.split('|').map(p => p.trim()).filter(Boolean);
    const criteria = [];
    const unlocks = [];
    const costs = [];
    parts.forEach(part => {
      if (part.startsWith('소모:') || part.includes('소모:')) {
        costs.push(part.replace(/^소모:\s*/, '').trim());
      } else if (
        part.includes('레벨 달성') ||
        part.includes('포인트 이상') ||
        part.includes('성격에') ||
        part.includes('습득') ||
        part.includes('보유') ||
        part.includes('평가')
      ) {
        criteria.push(part);
      } else {
        unlocks.push(part);
      }
    });

    evoCondHtml = `
      <section>
        <h3>진화 조건 및 해제</h3>
        ${criteria.length ? `<p><strong>진화 기준:</strong> ${escapeHtml(criteria.join(', '))}</p>` : ''}
        ${unlocks.length ? `<p><strong>진화 해제:</strong> ${escapeHtml(unlocks.join(', '))}</p>` : ''}
        ${costs.length ? `<p><strong>소모 재료:</strong> ${escapeHtml(costs.join(', '))}</p>` : ''}
      </section>
    `;
  }

  // Evolution tree links
  let evoTreeHtml = '';
  if (item.evolution && item.evolution.length > 0) {
    const routes = item.regionId && item.evolutionRoutes?.length ? item.evolutionRoutes : [item.evolution];
    const treeLinks = routes.map(route => {
      const routeLinks = route.map(node => {
        const isCurrent = node.name === item.name;
        const nodeLabel = `[${node.stage}] NO.${node.number} ${node.name || '미공개'}`;
        if (!node.name) {
          return `<li>${escapeHtml(nodeLabel)}</li>`;
        }
        return isCurrent
          ? `<li><strong>${escapeHtml(nodeLabel)} (현재)</strong></li>`
          : `<li><a href="/gallery/aniimo/character/${encodeURIComponent(node.name)}${item.regionId && node.formKey && node.formKey !== 'basic-form' ? `?form=${encodeURIComponent(node.formKey)}` : ''}">${escapeHtml(nodeLabel)}</a></li>`;
      }).join('');
      return item.regionId ? `<li><ul>${routeLinks}</ul></li>` : routeLinks;
    }).join('');
    evoTreeHtml = `<h2>진화 계보</h2><ul>${treeLinks}</ul>${evoCondHtml}`;
  }

  // Forms data
  let formsHtml = '';
  if (item.forms && item.forms.length > 0) {
    const formItems = item.forms.map(form => {
      const formStats = Object.entries(form.stats || {}).map(([k, v]) => `${STAT_LABEL_MAP[k] || k}: ${v}`).join(' · ');
      const formLocs = (form.locations || []).join(', ') || '정보 없음';
      const formDetails = item.regionId ? `<p>${escapeHtml(form.description || '')}</p>${['traits', 'explorationSkills', 'combatSkills', 'uniqueSkills'].map(field => (form[field] || []).map(skill => `<section><h4>${escapeHtml(skill.name)}</h4><p>${escapeHtml(skill.description)}</p></section>`).join('')).join('')}` : '';
      return `<div>
        <h3>${escapeHtml(form.label || form.key)}</h3>
        <p>원소: ${escapeHtml((form.elements || []).join('/'))} | 역할: ${escapeHtml((form.positions || []).join('/'))}</p>
        <p>능력치: ${escapeHtml(formStats)}</p>
        <p>출현 위치: ${escapeHtml(formLocs)}</p>
        ${formDetails}
      </div>`;
    }).join('');
    formsHtml = `<h2>형태별 정보</h2>${formItems}`;
  }

  // Skills
  const skills = [...(item.combatSkills || []), ...(item.uniqueSkills || [])];
  const skillHtml = skills.map(skill => `
    <section>
      <h3>${escapeHtml(skill.name)}</h3>
      <p>${escapeHtml(skill.description)}</p>
      <p>${escapeHtml(skill.skillType)} · 에너지 ${escapeHtml(skill.energyCost)} · 위력 ${escapeHtml(skill.power)}</p>
    </section>
  `).join('');

  // Locations
  const locationHtml = item.locations?.length
    ? `<h2>출현 지역</h2><ul>${item.locations.map(loc => item.regionId && loc === '미확인 구역' ? `<li>${escapeHtml(loc)}</li>` : `<li><a href="${aniimoLocationPath(loc, item.regionId, OFFICIAL_ANIIMO_HABITATS)}">${escapeHtml(loc)}</a></li>`).join('')}</ul>`
    : '';

  // Traits
  const traitsHtml = item.traits?.length
    ? `<h2>애니모 특성</h2>${item.traits.map(trait => `<h3>${escapeHtml(trait.name)}</h3><p>${escapeHtml(trait.description)}</p>`).join('')}`
    : '';

  return `<article>
    <h1>${escapeHtml(item.name)}</h1>
    <p>NO.${escapeHtml(item.number)} · 원소: ${escapeHtml(item.elements.join('/'))} · 포지션: ${escapeHtml(item.positions.join('/'))} · <a href="/gallery/aniimo/type-chart">원소 상성표 보기</a></p>${item.checkedAt ? `
    <p>공식 도감 기준 · 확인일 ${escapeHtml(item.checkedAt)}</p>` : ''}
    <h2>소개</h2>
    <p>${escapeHtml(item.description)}</p>
    <h2>기본 능력치</h2>
    <dl>${statsList}</dl>
    ${evoTreeHtml}
    ${formsHtml}
    ${locationHtml}
    ${traitsHtml}
    <h2>스킬 소개</h2>
    ${skillHtml}
    <p><a href="/gallery/aniimo">애니모 허브</a> &gt; <a href="/gallery/aniimo/characters">애니모 도감</a></p>
  </article>`;
}

function getFallbackMeta(routePath) {
  const parts = routePath.split('/').filter(Boolean).map(part => decodeURIComponent(part));
  const entityName = parts.at(-1) || 'Rira Archive';
  const game = parts[1];
  const type = parts[2];
  const gameLabel = game === 'hsr' ? '붕괴: 스타레일' : game === 'ww' ? '명조' : game === 'nte' ? '이환(NTE)' : game === 'aniimo' ? '애니모(Aniimo)' : 'Rira Archive';
  const typeLabels = {
    lightcone: '광추', relic: '유물', ornament: '차원 장신구', echo: '에코',
    weapon: '무기', character: '캐릭터', guide: '공략', guides: '공략 모음',
    tierlist: '티어표', parties: '추천 파티', terminology: '용어집',
    locations: '서식지 도감', 'party-builder': '파티 추천', notices: '공지사항',
    characters: '캐릭터 도감', lightcones: '광추 도감', relics: '유물·장신구 도감', weapons: '무기 도감',
    echoes: '에코 도감', arcs: '아크 도감', consoles: '콘솔', mobility: '이동 수단', vehicles: '차량',
    'character-guides': '캐릭터 공략', inventory: '인벤토리'
  };
  const typeLabel = typeLabels[type] || typeLabels[entityName] || '게임 정보';
  const title = parts.length >= 4
    ? `${entityName} 상세 정보 | ${gameLabel} ${typeLabel} DB`
    : `${gameLabel} ${typeLabel} | Rira Archive 공략 DB`;
  const description = parts.length >= 4
    ? `${gameLabel} ${entityName}의 최신 상세 능력치, 핵심 효과, 획득 정보와 추천 활용법을 Rira Archive 데이터베이스에서 확인하세요.`
    : `${gameLabel} ${typeLabel}의 최신 데이터와 실전 공략, 추천 세팅 및 관련 상세 페이지를 Rira Archive에서 한눈에 확인하세요.`;
  const heading = parts.length >= 4 ? entityName : `${gameLabel} ${typeLabel}`;
  const content = `<article><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(description)}</p></article>`;
  return { title, description, content };
}

// ---------------------------------------------------------------------
// SEO HTML Generators & Localization
// ---------------------------------------------------------------------
const WW_KO_FILE = path.join(ROOT_DIR, 'common-hub', 'locales', 'ww', 'ww_characters_ko.json');
const WW_WEAPON_KO_FILE = path.join(ROOT_DIR, 'common-hub', 'locales', 'ww', 'ww_weapons_ko.json');
const HSR_KO_FILE = path.join(ROOT_DIR, 'common-hub', 'locales', 'hsr', 'hsr_characters_ko.json');

const wwKoData = fs.existsSync(WW_KO_FILE) ? JSON.parse(fs.readFileSync(WW_KO_FILE, 'utf8')) : {};
const wwWeaponKoData = fs.existsSync(WW_WEAPON_KO_FILE) ? JSON.parse(fs.readFileSync(WW_WEAPON_KO_FILE, 'utf8')) : {};
const hsrKoData = fs.existsSync(HSR_KO_FILE) ? JSON.parse(fs.readFileSync(HSR_KO_FILE, 'utf8')) : {};
// Trailblazer text uses the game's gender markup {F#소녀}{M#소년}; static HTML shows both forms.
const hsrText = value => typeof value === 'string' ? value.replace(/\{F#([^{}]*)\}=?\{M#([^{}]*)\}/g, '$1/$2').replace(/\{M#([^{}]*)\}=?\{F#([^{}]*)\}/g, '$2/$1') : value;
const wwGuideAnalysis = fs.existsSync(WW_GUIDE_ANALYSIS_FILE) ? sanitizePublicGuideData(JSON.parse(fs.readFileSync(WW_GUIDE_ANALYSIS_FILE, 'utf8'))) : {};

function getRouteDisplayLabel(route) {
  route = koreanEntityPath(route);
  const decoded = decodeURI(route);
  const segments = decoded.split('/').filter(Boolean);

  // HSR character: /gallery/hsr/character/:id
  if (segments[1] === 'hsr' && segments[2] === 'character') {
    const id = segments[3];
    const isGuide = segments[4] === 'guide';
    const char = parseHsrCharacter(id);
    let name = hsrKoData[`character.${id}.name`] || char?.name || id;
    if (name.startsWith('character.')) name = char?.folderName || id;

    if (isGuide) {
      return `${name} 세팅 공략 (광추·유물·목표 스탯)`;
    }
    const rarity = char?.rarity ? `${char.rarity}성` : '5성';
    const attribute = char?.attribute ? ` · ${char.attribute}` : '';
    const path = char?.path ? ` · ${char.path}` : '';
    return `${name} (${rarity}${attribute}${path})`;
  }

  // HSR equipment
  if (segments[1] === 'hsr' && segments[2] === 'lightcone') {
    return `광추 · ${decodeURIComponent(segments[3])}`;
  }
  if (segments[1] === 'hsr' && segments[2] === 'relic') {
    return `유물 · ${decodeURIComponent(segments[3])} (2/4세트 효과)`;
  }
  if (segments[1] === 'hsr' && segments[2] === 'ornament') {
    return `차원 장신구 · ${decodeURIComponent(segments[3])} (2세트 효과)`;
  }

  // WW character: /gallery/ww/character/:id
  if (segments[1] === 'ww' && segments[2] === 'character') {
    const id = segments[3];
    const isGuide = segments[4] === 'guide';
    const char = parseWwCharacter(id);
    let name = wwKoData[`character.${id}.name`] || char?.name || id;
    if (name.startsWith('character.')) name = char?.folderName || id;

    if (isGuide) {
      return `${name} 종결 세팅 공략 (무기·에코 랭킹 & 파티 시너지)`;
    }
    const attribute = char?.attribute ? `${char.attribute}` : '';
    const weapon = char?.weaponType ? ` · ${char.weaponType}` : '';
    const desc = attribute || weapon ? ` (${attribute}${weapon})` : '';
    return `${name}${desc}`;
  }

  // WW equipment
  if (segments[1] === 'ww' && segments[2] === 'weapon') {
    return `무기 · ${decodeURIComponent(segments[3])}`;
  }
  if (segments[1] === 'ww' && segments[2] === 'echo') {
    return `에코 · ${decodeURIComponent(segments[3])}`;
  }

  // NTE character: /gallery/nte/character/:name
  if (segments[1] === 'nte' && segments[2] === 'character') {
    return `${decodeURIComponent(segments[3])} (이환 캐릭터 정보 & 추천 아크)`;
  }
  if (segments[1] === 'nte' && segments[2] === 'weapon') {
    return `아크 · ${decodeURIComponent(segments[3])}`;
  }

  // Aniimo: /gallery/aniimo/character/:name
  if (segments[1] === 'aniimo' && segments[2] === 'character') {
    return `애니모 · ${decodeURIComponent(segments[3])}`;
  }
  if (segments[1] === 'aniimo' && segments[2] === 'location') {
    return `서식지 · ${decodeURIComponent(segments[3]).replace(/-/g, ' ')}`;
  }

  return decodeURIComponent(segments.at(-1) || route);
}

function generateInternalLinkList(title, routes) {
  if (routes.length === 0) return '';
  const links = routes.map(route => {
    const label = getRouteDisplayLabel(route);
    return `<li><a href="${escapeHtml(route)}">${escapeHtml(label)}</a></li>`;
  }).join('\n');
  return `<nav aria-label="${escapeHtml(title)}"><h2>${escapeHtml(title)}</h2><ul>${links}</ul></nav>`;
}

function generateAdjacentRouteNavigation(currentRoute, routes, title) {
  const currentIndex = routes.indexOf(currentRoute);
  if (currentIndex < 0 || routes.length < 2) return '';

  const adjacentRoutes = [routes[currentIndex - 1], routes[currentIndex + 1]].filter(Boolean);
  const links = adjacentRoutes.map((route, index) => {
    const direction = currentIndex > 0 && index === 0 ? '이전' : '다음';
    return `<li><a href="${escapeHtml(route)}">${direction}: ${escapeHtml(getRouteDisplayLabel(route))}</a></li>`;
  }).join('');

  return `<nav aria-label="${escapeHtml(title)}"><h2>${escapeHtml(title)}</h2><ul>${links}</ul></nav>`;
}

function generateWwCharacterHtml(id, wwGuidesMap, wwPartiesList) {
  const char = parseWwCharacter(id);
  let name = wwKoData[`character.${id}.name`] || (char ? char.name : null) || id;
  if (name && name.startsWith('character.')) {
    name = char?.folderName || id;
  }
  let briefInfo = wwKoData[`character.${id}.briefInfo`] || char?.briefInfo || '';
  if (briefInfo && briefInfo.startsWith('character.')) {
    briefInfo = '';
  }
  const guide = wwGuidesMap.get(id) || wwGuidesMap.get(name);
  const matchedParties = getWwPartiesForCharacter(id, name, wwPartiesList);

  let bestGear = extractNameArray(guide?.echoSets);
  let subGear = extractNameArray(guide?.mainEchoes);
  if (bestGear.length === 0 && guide?.variants?.[0]) {
    bestGear = extractNameArray(guide.variants[0].echoSets);
    subGear = extractNameArray(guide.variants[0].mainEchoes);
  }

  const bestWeapons = (guide?.weapons || [])
    .sort((a, b) => (a.rank || 0) - (b.rank || 0))
    .map(w => ({
      name: w.name,
      rank: w.rank,
      note: w.note
    }));

  const targetStats = formatTargetStats(guide?.targetStats);
  const mainStatsStr = formatWwMainStats(guide?.mainStats || (guide?.variants?.[0]?.mainStats));
  const subStats = guide?.subStats || [];
  const synergyChars = guide?.synergyCharacters || [];

  const normData = {
    name,
    gameName: '명조: 워더링 웨이브',
    rarityStr: char?.rarity ? `${char.rarity}성 ` : '5성 ',
    attributeStr: char?.attribute ? `${char.attribute} 속성 ` : '',
    typeStr: char?.weaponType ? `${char.weaponType} 무기 ` : '',
    briefInfo,
    bestGear,
    subGear,
    bestWeapons: bestWeapons.map(w => w.name),
    targetStats,
    mainStatsStr,
    subStats,
    parties: matchedParties,
    synergyChars
  };

  const narrativeSummaryHtml = generateNarrativeSummaryHtml(normData);

  let html = `<article>\n`;
  html += `<h1>명조 ${escapeHtml(name)} 캐릭터 정보</h1>\n`;
  html += `<p><strong>분류:</strong> ${escapeHtml(normData.rarityStr)}${escapeHtml(normData.attributeStr)}${escapeHtml(normData.typeStr)} | <strong>게임:</strong> 명조: 워더링 웨이브</p>\n`;
  if (briefInfo) {
    html += `<p>${richText(briefInfo)}</p>\n`;
  }

  // 1. Base Stats
  if (char?.baseStats) {
    const lv90 = char.baseStats.lv90 || {};
    html += `<h2>기본 능력치 (Lv.90 기준)</h2>\n<ul>\n`;
    if (lv90['기초 HP']) html += `<li><strong>기초 HP:</strong> ${escapeHtml(lv90['기초 HP'])}</li>\n`;
    if (lv90['기초 공격력']) html += `<li><strong>기초 공격력:</strong> ${escapeHtml(lv90['기초 공격력'])}</li>\n`;
    if (lv90['기초 방어력']) html += `<li><strong>기초 방어력:</strong> ${escapeHtml(lv90['기초 방어력'])}</li>\n`;
    html += `</ul>\n`;
  }

  // 5. Skills
  const skills = char?.skills || [];
  if (skills.length > 0) {
    html += `<h2>스킬 및 공명 회로 정보</h2>\n`;
    skills.forEach(s => {
      let sName = wwKoData[s.name] || s.name;
      let sDesc = (wwKoData[s.description] || s.description || '').replace(/==|\*\*/g, '');
      const tagStr = s.tag ? ` (${escapeHtml(s.tag)})` : '';
      html += `<h3>${escapeHtml(sName)}${tagStr}</h3>\n<p>${richText(sDesc || '')}</p>\n`;
    });
  }

  // 6. Resonance Chain (Eidolons)
  const eidolons = char?.eidolons || [];
  if (eidolons.length > 0) {
    html += `<h2>공명 체인 돌파 효과</h2>\n`;
    eidolons.forEach(e => {
      let eName = wwKoData[e.name] || e.name;
      let eDesc = (wwKoData[e.description] || e.description || '').replace(/==|\*\*/g, '');
      html += `<h3>${escapeHtml(e.rank || '')}: ${escapeHtml(eName || '')}</h3>\n<p>${richText(eDesc || '')}</p>\n`;
    });
  }

  // 7. Materials
  if (char?.materials_v2) {
    html += `<h2>돌파 및 스킬 육성 재료</h2>\n`;
    if (char.materials_v2.ascension?.length > 0) {
      html += `<h3>공명자 돌파 재료</h3>\n<ul>\n`;
      char.materials_v2.ascension.forEach(m => {
        html += `<li>${escapeHtml(m.name)} x${escapeHtml(m.count)}</li>\n`;
      });
      html += `</ul>\n`;
    }
  }

  // Setting content comes after the character data (search recovery D2): the
  // detail page is the character reference and the guide is the setting page.
  // With a guide, keep only the summary and links; without one, keep it all.
  let setting = '';
  // 2. Recommended Weapons & Echoes with clickable links
  if (bestWeapons.length > 0) {
    setting += `<h2>추천 무기 순위</h2>\n<ol>\n`;
    bestWeapons.forEach(w => {
      const noteStr = w.note ? ` (${escapeHtml(w.note)})` : '';
      const weaponRoute = `/gallery/ww/weapon/${encodeURIComponent(w.name)}`;
      const link = globalSitemapRouteSet.has(weaponRoute)
        ? `<a href="${weaponRoute}">${escapeHtml(w.name)}</a>`
        : escapeHtml(w.name);
      setting += `<li><strong>[${w.rank || ''}순위]</strong> ${link}${noteStr}</li>\n`;
    });
    setting += `</ol>\n`;
  }

  if (bestGear.length > 0) {
    setting += `<h2>추천 에코 세트</h2>\n<ul>\n`;
    bestGear.forEach(e => {
      const echoRoute = `/gallery/ww/echo/${encodeURIComponent(e)}`;
      const link = globalSitemapRouteSet.has(echoRoute)
        ? `<a href="${echoRoute}">${escapeHtml(e)}</a>`
        : escapeHtml(e);
      setting += `<li>${link}</li>\n`;
    });
    setting += `</ul>\n`;
  }

  // 3. Recommended Parties
  if (matchedParties.length > 0) {
    setting += `<h2>추천 파티 조합</h2>\n`;
    matchedParties.forEach(p => {
      const memberLinks = (p.members || []).map(m => {
        const memberId = globalWwNameToIdMap.get(m.trim()) || globalWwNameToIdMap.get(m);
        const memberRoute = memberId ? `/gallery/ww/character/${encodeURIComponent(memberId)}` : null;
        if (memberRoute && globalSitemapRouteSet.has(memberRoute)) {
          return `<a href="${memberRoute}">${escapeHtml(m)}</a>`;
        }
        return escapeHtml(m);
      }).join(', ');
      setting += `<section><h3>${escapeHtml(p.name)}</h3><p>${memberLinks}</p>${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}</section>\n`;
    });
  }

  const guideRoute = `/gallery/ww/character/${encodeURIComponent(id)}/guide`;
  html += narrativeSummaryHtml;
  if (guide && globalSitemapRouteSet.has(guideRoute)) {
    const linkList = (label, items, kind) => items.length
      ? `<li><strong>${label}:</strong> ${items.map(item => {
        const route = `/gallery/ww/${kind}/${encodeURIComponent(item)}`;
        return globalSitemapRouteSet.has(route) ? `<a href="${route}">${escapeHtml(item)}</a>` : escapeHtml(item);
      }).join(', ')}</li>\n`
      : '';
    html += `<ul>\n${linkList('추천 무기', bestWeapons.slice(0, 3).map(weapon => weapon.name), 'weapon')}${linkList('추천 에코 세트', bestGear, 'echo')}`
      + (matchedParties.length ? `<li><strong>추천 파티:</strong> ${matchedParties.map(party => escapeHtml(party.name)).join(', ')}</li>\n` : '')
      + `</ul>\n`;
    html += `<p><a href="${guideRoute}"><strong>${escapeHtml(name)} 무기·에코 세팅 공략 전문 보기</strong></a></p>\n`;
  } else {
    html += setting;
  }

  html += `<p><a href="/gallery/ww">명조 공명자 목록으로 돌아가기</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateHsrCharacterHtml(id, hsrGuidesMap, hsrPartiesList) {
  const char = parseHsrCharacter(id);
  let name = hsrKoData[`character.${id}.name`] || (char ? char.name : null) || id;
  if (name && name.startsWith('character.')) {
    name = char?.folderName || id;
  }
  let briefInfo = char?.briefInfo || hsrKoData[`character.${id}.briefInfo`] || '';
  if (briefInfo && briefInfo.startsWith('character.')) {
    briefInfo = '';
  }
  const guide = hsrGuidesMap.get(name) || (char?.folderName ? hsrGuidesMap.get(char.folderName) : null) || hsrGuidesMap.get(id);
  const matchedParties = getHsrPartiesForCharacter(name, id, hsrPartiesList);

  const bestLcsRaw = [
    ...(Array.isArray(guide?.bestLightCones) ? guide.bestLightCones : []),
    ...(Array.isArray(guide?.variants?.[0]?.bestLightCones) ? guide.variants[0].bestLightCones : [])
  ];
  const bestLightCones = bestLcsRaw.map((lc, idx) => ({
    name: typeof lc === 'string' ? lc.trim() : lc?.name?.trim(),
    note: typeof lc === 'object' ? lc?.note : '',
    rank: idx + 1
  })).filter(l => l.name);

  const bestRelicsRaw = [
    ...(Array.isArray(guide?.bestRelics) ? guide.bestRelics : []),
    ...(Array.isArray(guide?.variants?.[0]?.bestRelics) ? guide.variants[0].bestRelics : [])
  ];
  const bestRelics = bestRelicsRaw.map(r => ({
    name: typeof r === 'string' ? r.trim() : r?.name?.trim(),
    note: typeof r === 'object' ? r?.note : ''
  })).filter(r => r.name);

  const bestOrnamentsRaw = [
    ...(Array.isArray(guide?.bestOrnaments) ? guide.bestOrnaments : []),
    ...(Array.isArray(guide?.variants?.[0]?.bestOrnaments) ? guide.variants[0].bestOrnaments : [])
  ];
  const bestOrnaments = bestOrnamentsRaw.map(o => ({
    name: typeof o === 'string' ? o.trim() : o?.name?.trim(),
    note: typeof o === 'object' ? o?.note : ''
  })).filter(o => o.name);

  const targetStats = formatTargetStats(guide?.targetStats || (guide?.variants?.[0]?.targetStats));
  const mainStatsStr = formatHsrMainStats(guide?.mainStats || (guide?.variants?.[0]?.mainStats));
  const subStats = guide?.subStats || guide?.variants?.[0]?.subStats || [];

  const normData = {
    name,
    gameName: '붕괴: 스타레일',
    rarityStr: char?.rarity ? `${char.rarity}성 ` : '5성 ',
    attributeStr: char?.attribute ? `${char.attribute} 속성 ` : '',
    typeStr: char?.path ? `${char.path} 운명의 길 ` : '',
    briefInfo,
    bestGear: bestRelics.map(r => r.name),
    subGear: bestOrnaments.map(o => o.name),
    bestWeapons: bestLightCones.map(l => l.name),
    targetStats,
    mainStatsStr,
    subStats,
    parties: matchedParties,
    synergyChars: []
  };

  const narrativeSummaryHtml = generateNarrativeSummaryHtml(normData);

  let html = `<article>\n`;
  html += `<h1>${escapeHtml(name)} 캐릭터 정보</h1>\n`;
  html += `<p><strong>분류:</strong> ${escapeHtml(normData.rarityStr)}${escapeHtml(normData.attributeStr)}${escapeHtml(normData.typeStr)} | <strong>게임:</strong> 붕괴: 스타레일</p>\n`;
  if (briefInfo) {
    html += `<p>${richText(briefInfo)}</p>\n`;
  }

  // 1. Base Stats
  if (char?.baseStats) {
    const lv80 = char.baseStats.lv80 || {};
    html += `<h2>기본 능력치 (Lv.80 기준)</h2>\n<ul>\n`;
    if (lv80['기초 HP']) html += `<li><strong>기초 HP:</strong> ${escapeHtml(lv80['기초 HP'])}</li>\n`;
    if (lv80['기초 공격력']) html += `<li><strong>기초 공격력:</strong> ${escapeHtml(lv80['기초 공격력'])}</li>\n`;
    if (lv80['기초 방어력']) html += `<li><strong>기초 방어력:</strong> ${escapeHtml(lv80['기초 방어력'])}</li>\n`;
    if (char.baseStats.speed) html += `<li><strong>기본 속도:</strong> ${escapeHtml(char.baseStats.speed)}</li>\n`;
    if (char.baseStats.energy) html += `<li><strong>에너지 최대치:</strong> ${escapeHtml(char.baseStats.energy)}</li>\n`;
    html += `</ul>\n`;
  }

  // 5. Skills
  const skills = char?.skills || [];
  if (skills.length > 0) {
    html += `<h2>스킬 및 행적 정보</h2>\n`;
    skills.forEach(s => {
      const tagStr = s.tag ? ` (${escapeHtml(s.tag)})` : '';
      html += `<h3>${escapeHtml(s.name)}${tagStr}</h3>\n<p>${richText(s.description || '')}</p>\n`;
    });
  }

  // 6. Eidolons
  const eidolons = char?.eidolons || [];
  if (eidolons.length > 0) {
    html += `<h2>성혼 돌파 효과</h2>\n`;
    eidolons.forEach(e => {
      html += `<h3>${escapeHtml(e.rank || '')}: ${escapeHtml(e.name || '')}</h3>\n<p>${richText(e.description || '')}</p>\n`;
    });
  }

  // 7. Materials
  if (char?.materials_v2) {
    html += `<h2>승급 및 행적 육성 재료</h2>\n`;
    if (char.materials_v2.ascension?.length > 0) {
      html += `<h3>승급 필요 재료</h3>\n<ul>\n`;
      char.materials_v2.ascension.forEach(m => {
        html += `<li>${escapeHtml(m.name)} x${escapeHtml(m.count)}</li>\n`;
      });
      html += `</ul>\n`;
    }
    if (char.materials_v2.traces?.length > 0) {
      html += `<h3>행적 레벨업 필요 재료</h3>\n<ul>\n`;
      char.materials_v2.traces.forEach(m => {
        html += `<li>${escapeHtml(m.name)} x${escapeHtml(m.count)}</li>\n`;
      });
      html += `</ul>\n`;
    }
  }

  // Setting content comes after the character data (search recovery D2): the
  // detail page is the character reference and the guide is the setting page.
  // With a guide, keep only the summary and links; without one, keep it all.
  let setting = '';
  // 2. Recommended Equipment (Light Cones, Relics, Ornaments) with clickable links
  if (bestLightCones.length > 0) {
    setting += `<h2>추천 광추 순위</h2>\n<ol>\n`;
    bestLightCones.forEach(lc => {
      const noteStr = lc.note ? ` (${escapeHtml(lc.note)})` : '';
      const lcRoute = `/gallery/hsr/lightcone/${encodeURIComponent(lc.name)}`;
      const link = globalSitemapRouteSet.has(lcRoute)
        ? `<a href="${lcRoute}">${escapeHtml(lc.name)}</a>`
        : escapeHtml(lc.name);
      setting += `<li><strong>[${lc.rank}순위]</strong> ${link}${noteStr}</li>\n`;
    });
    setting += `</ol>\n`;
  }

  if (bestRelics.length > 0 || bestOrnaments.length > 0) {
    setting += `<h2>추천 유물 및 차원 장신구 세팅</h2>\n`;
    if (bestRelics.length > 0) {
      setting += `<h3>추천 터널 유물</h3>\n<ul>\n`;
      bestRelics.forEach(r => {
        const noteStr = r.note ? ` (${escapeHtml(r.note)})` : '';
        const relicRoute = `/gallery/hsr/relic/${encodeURIComponent(r.name)}`;
        const link = globalSitemapRouteSet.has(relicRoute)
          ? `<a href="${relicRoute}">${escapeHtml(r.name)}</a>`
          : escapeHtml(r.name);
        setting += `<li>${link}${noteStr}</li>\n`;
      });
      setting += `</ul>\n`;
    }
    if (bestOrnaments.length > 0) {
      setting += `<h3>추천 차원 장신구</h3>\n<ul>\n`;
      bestOrnaments.forEach(o => {
        const noteStr = o.note ? ` (${escapeHtml(o.note)})` : '';
        const ornamentRoute = `/gallery/hsr/ornament/${encodeURIComponent(o.name)}`;
        const link = globalSitemapRouteSet.has(ornamentRoute)
          ? `<a href="${ornamentRoute}">${escapeHtml(o.name)}</a>`
          : escapeHtml(o.name);
        setting += `<li>${link}${noteStr}</li>\n`;
      });
      setting += `</ul>\n`;
    }
  }

  // 3. Recommended Parties
  if (matchedParties.length > 0) {
    setting += `<h2>추천 파티 조합</h2>\n`;
    matchedParties.forEach(p => {
      const memberLinks = (p.members || []).map(m => {
        const memberId = globalHsrNameToIdMap.get(m.trim()) || globalHsrNameToIdMap.get(m);
        const memberRoute = memberId ? `/gallery/hsr/character/${encodeURIComponent(memberId)}` : null;
        if (memberRoute && globalSitemapRouteSet.has(memberRoute)) {
          return `<a href="${memberRoute}">${escapeHtml(m)}</a>`;
        }
        return escapeHtml(m);
      }).join(', ');
      setting += `<section><h3>${escapeHtml(p.name)}</h3><p>${memberLinks}</p>${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}</section>\n`;
    });
  }

  const guideRoute = `/gallery/hsr/character/${encodeURIComponent(id)}/guide`;
  html += narrativeSummaryHtml;
  if (guide && globalSitemapRouteSet.has(guideRoute)) {
    const linkList = (label, items, kind) => items.length
      ? `<li><strong>${label}:</strong> ${items.map(item => {
        const route = `/gallery/hsr/${kind}/${encodeURIComponent(item.name)}`;
        return globalSitemapRouteSet.has(route) ? `<a href="${route}">${escapeHtml(item.name)}</a>` : escapeHtml(item.name);
      }).join(', ')}</li>\n`
      : '';
    html += `<ul>\n${linkList('추천 광추', bestLightCones.slice(0, 3), 'lightcone')}${linkList('추천 터널 유물', bestRelics, 'relic')}${linkList('추천 차원 장신구', bestOrnaments, 'ornament')}`
      + (matchedParties.length ? `<li><strong>추천 파티:</strong> ${matchedParties.map(party => escapeHtml(party.name)).join(', ')}</li>\n` : '')
      + `</ul>\n`;
    html += `<p><a href="${guideRoute}"><strong>${escapeHtml(name)} 장비·파티 세팅 공략 전문 보기</strong></a></p>\n`;
  } else {
    html += setting;
  }

  html += `<p><a href="/gallery/hsr">붕괴: 스타레일 캐릭터 목록으로 돌아가기</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateWwGuideHtml(id, guide, char) {
  let name = wwKoData[`character.${id}.name`] || char?.name || guide?.name || id;
  if (name && name.startsWith('character.')) {
    name = char?.folderName || guide?.name || id;
  }
  let html = `<article>\n`;
  html += `<h1>명조: 워더링 웨이브 ${escapeHtml(name)} 종결 육성 공략 가이드</h1>\n`;
  html += `<p>${escapeHtml(name)}의 추천 무기, 에코 세트와 메인 에코, 목표 능력치, 주·부 옵션 및 스킬 육성 순서를 한 페이지에서 비교할 수 있도록 정리했습니다.</p>\n`;
  if (guide?.patchVersion) {
    html += `<p><strong>적용 패치 버전:</strong> v${escapeHtml(guide.patchVersion)}</p>\n`;
  }

  // 추천 무기 랭킹
  if (guide?.weapons && Array.isArray(guide.weapons) && guide.weapons.length > 0) {
    html += `<h2>${escapeHtml(name)} 추천 무기 순위</h2>\n<ol>\n`;
    guide.weapons.forEach(w => {
      let wName = w.name;
      let wNote = w.note;
      if (!wNote && (wName.includes(':') || wName.includes('：'))) {
        const parts = wName.split(/[:：]/);
        wName = parts[0].trim();
        wNote = parts.slice(1).join(':').trim();
      }
      html += `<li><strong>${w.rank || ''}순위:</strong> ${escapeHtml(wName)}${wNote ? ` (${escapeHtml(wNote)})` : ''}</li>\n`;
    });
    html += `</ol>\n`;
  }

  if (guide?.variants && Array.isArray(guide.variants) && guide.variants.length > 0) {
    html += `<h2>세팅 유형별 에코 선택</h2>\n`;
    guide.variants.forEach(variant => {
      html += `<section><h3>${escapeHtml(variant.name || '추천 세팅')}</h3>\n`;
      if (Array.isArray(variant.echoSets) && variant.echoSets.length > 0) {
        html += `<h4>에코 세트</h4>\n<ul>\n`;
        variant.echoSets.forEach(echoSet => {
          const echoSetName = typeof echoSet === 'string' ? echoSet : echoSet?.name;
          const echoSetNote = typeof echoSet === 'object' && echoSet ? echoSet.note : '';
          if (echoSetName) html += `<li><strong>${escapeHtml(echoSetName)}</strong>${echoSetNote ? ` — ${escapeHtml(echoSetNote)}` : ''}</li>\n`;
        });
        html += `</ul>\n`;
      }
      if (Array.isArray(variant.mainEchoes) && variant.mainEchoes.length > 0) {
        html += `<h4>메인 에코</h4>\n<ul>\n`;
        variant.mainEchoes.forEach(mainEcho => {
          const mainEchoName = typeof mainEcho === 'string' ? mainEcho : mainEcho?.name;
          const mainEchoReason = typeof mainEcho === 'object' && mainEcho ? mainEcho.reason : '';
          if (mainEchoName) html += `<li><strong>${escapeHtml(mainEchoName)}</strong>${mainEchoReason ? ` — ${escapeHtml(mainEchoReason)}` : ''}</li>\n`;
        });
        html += `</ul>\n`;
      }
      html += `</section>\n`;
    });
  }

  // 추천 에코 세트
  if (guide?.echoSets && Array.isArray(guide.echoSets) && guide.echoSets.length > 0) {
    html += `<h2>추천 에코 세트</h2>\n<ul>\n`;
    guide.echoSets.forEach(e => {
      let eName = typeof e === 'string' ? e : e?.name;
      let eNote = typeof e === 'object' && e ? e.note : '';
      if (!eNote && (eName.includes(':') || eName.includes('：'))) {
        const parts = eName.split(/[:：]/);
        eName = parts[0].trim();
        eNote = parts.slice(1).join(':').trim();
      }
      html += `<li>${escapeHtml(eName)}${eNote ? ` (${escapeHtml(eNote)})` : ''}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // 메인 에코
  if (guide?.mainEchoes && Array.isArray(guide.mainEchoes) && guide.mainEchoes.length > 0) {
    html += `<h2>메인 에코 및 채용 이유</h2>\n<ul>\n`;
    guide.mainEchoes.forEach(me => {
      let meName = me.name;
      let meReason = me.reason;
      if (!meReason && (meName.includes(':') || meName.includes('：'))) {
        const parts = meName.split(/[:：]/);
        meName = parts[0].trim();
        meReason = parts.slice(1).join(':').trim();
      }
      html += `<li><strong>${escapeHtml(meName)}</strong>${meReason ? `: ${escapeHtml(meReason)}` : ''}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // 종결 목표 스탯
  if (guide?.targetStats && Array.isArray(guide.targetStats) && guide.targetStats.length > 0) {
    html += `<h2>목표 육성 수치 (종결 스탯)</h2>\n<ul>\n`;
    guide.targetStats.forEach(ts => {
      if (ts && ts.label) {
        html += `<li><strong>${escapeHtml(ts.label)}:</strong> ${escapeHtml(ts.value || '')}</li>\n`;
      }
    });
    html += `</ul>\n`;
  }

  // 에코 주옵션
  if (guide?.mainStats && Array.isArray(guide.mainStats) && guide.mainStats.length > 0) {
    html += `<h2>에코 코스트별 주옵션</h2>\n<ul>\n`;
    guide.mainStats.forEach(ms => {
      const statsStr = Array.isArray(ms.stats) ? ms.stats.join(' or ') : (ms.stats || '');
      html += `<li><strong>${ms.cost} Cost:</strong> ${escapeHtml(statsStr)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // 추천 부옵션
  if (guide?.subStats && Array.isArray(guide.subStats) && guide.subStats.length > 0) {
    html += `<h2>에코 추천 부옵션 우선순위</h2>\n<p>${escapeHtml(guide.subStats.join(' > '))}</p>\n`;
  }

  // 스킬 우선순위
  if (guide?.skillPriority && Array.isArray(guide.skillPriority) && guide.skillPriority.length > 0) {
    html += `<h2>스킬 레벨업 우선순위</h2>\n<p>${escapeHtml(guide.skillPriority.join(' > '))}</p>\n`;
  }

  const analysis = wwGuideAnalysis[id];
  if (analysis) {
    html += `<h2>RIRA 분석 가이드</h2>\n`;
    if (analysis.role) html += `<p><strong>역할:</strong> ${escapeHtml(analysis.role)}</p>\n`;
    html += `<p>${escapeHtml(analysis.summary)}</p>\n`;
    if (analysis.teamPrinciple) html += `<h3>파티 구성 원리</h3>\n<p>${escapeHtml(analysis.teamPrinciple)}</p>\n`;
    if (Array.isArray(analysis.teams) && analysis.teams.length > 0) {
      html += `<h3>추천 파티</h3>\n<ul>\n${analysis.teams.map(team => `<li>${escapeHtml(team.label)}: ${escapeHtml(team.slots.map(slot => slot.join(' 또는 ')).join(' · '))}</li>`).join('\n')}\n</ul>\n`;
    }
    html += renderGuideGearReasons(analysis.gear);
    html += `<h3>강점</h3>\n<ul>\n`;
    analysis.strengths.forEach(item => { html += `<li>${escapeHtml(item)}</li>\n`; });
    html += `</ul>\n<h3>주의점</h3>\n<ul>\n`;
    analysis.weaknesses.forEach(item => { html += `<li>${escapeHtml(item)}</li>\n`; });
    html += `</ul>\n<h3>실전 운용 순서</h3>\n<ol>\n`;
    analysis.rotation.forEach(item => { html += `<li>${escapeHtml(item)}</li>\n`; });
    html += `</ol>\n<h3>운용 팁</h3>\n<ul>\n`;
    analysis.tips.forEach(item => { html += `<li>${escapeHtml(item)}</li>\n`; });
    html += `</ul>\n`;
  }

  // 파티 시너지
  const skillLabels = new Set([...(guide?.skillPriority || []), '스킬 레벨 업 우선 순위']);
  const synergyCharacters = Array.isArray(guide?.synergyCharacters)
    ? guide.synergyCharacters.filter(member => !skillLabels.has(member))
    : [];
  if (synergyCharacters.length > 0) {
    html += `<h2>추천 파티 조합 및 시너지 캐릭터</h2>\n<p>${escapeHtml(synergyCharacters.join(', '))}</p>\n`;
  } else if (guide?.isUniversalSynergy) {
    html += `<h2>파티 활용</h2>\n<p>${escapeHtml(name)}은 특정 파티원 한 명에게만 고정되지 않는 범용 지원 캐릭터입니다. 주력 딜러의 피해 유형과 교대 순서에 맞춰 편성하고, 버프·회복 효과가 필요한 공격 구간 전에 협주 에너지와 공명 해방을 준비하세요.</p>\n`;
  }

  html += `</article>`;
  return html;
}

// Party mentions in titles follow what the guide page shows: synergy members or registered parties.
function wwGuideHasParties(guide) {
  if (!guide || guide.isUniversalSynergy) return false;
  const skillLabels = new Set([...(guide.skillPriority || []), '스킬 레벨 업 우선 순위']);
  return (guide.synergyCharacters || []).some(member => !skillLabels.has(member));
}
function hsrGuideHasParties(guide, name, id, hsrPartiesList) {
  return (guide?.synergyCharacters?.length || 0) > 0 || getHsrPartiesForCharacter(name, id, hsrPartiesList || []).length > 0;
}

function generateHsrGuideHtml(id, guide, char, hsrPartiesList) {
  let name = hsrKoData[`character.${id}.name`] || char?.name || guide?.name || id;
  if (name && name.startsWith('character.')) {
    name = char?.folderName || guide?.name || id;
  }
  let html = `<article>\n`;
  html += `<h1>붕괴: 스타레일 ${escapeHtml(name)} 종결 육성 공략 가이드</h1>\n`;
  html += `<p>${escapeHtml(name)}의 광추·유물·차원 장신구 조합과 목표 능력치, 스킬 및 성혼 투자 순서를 한 페이지에서 비교할 수 있도록 정리했습니다.</p>\n`;
  if (guide?.patchVersion || guide?.lastUpdated) {
    html += `<p>`;
    if (guide.patchVersion) html += `<strong>적용 버전:</strong> ${escapeHtml(guide.patchVersion)} `;
    if (guide.lastUpdated) html += `<strong>최종 갱신:</strong> ${escapeHtml(guide.lastUpdated)}`;
    html += `</p>\n`;
  }

  // 추천 광추
  const lightCones = guide?.bestLightCones || guide?.variants?.[0]?.bestLightCones;
  if (lightCones && Array.isArray(lightCones) && lightCones.length > 0) {
    html += `<h2>${escapeHtml(name)} 추천 광추 랭킹</h2>\n<ol>\n`;
    lightCones.forEach((lc, idx) => {
      const lcName = typeof lc === 'string' ? lc : lc?.name;
      const lcNote = typeof lc === 'object' ? lc?.note : '';
      const lcRoute = `/gallery/hsr/lightcone/${encodeURIComponent(lcName)}`;
      const lcLabel = globalSitemapRouteSet.has(lcRoute)
        ? `<a href="${lcRoute}">${escapeHtml(lcName)}</a>`
        : escapeHtml(lcName);
      html += `<li><strong>${idx + 1}순위:</strong> ${lcLabel}${lcNote ? ` — ${escapeHtml(lcNote)}` : ''}</li>\n`;
    });
    html += `</ol>\n`;
  }

  // 추천 유물
  const relics = guide?.bestRelics || guide?.variants?.[0]?.bestRelics;
  if (relics && Array.isArray(relics) && relics.length > 0) {
    html += `<h2>추천 터널 유물 세트</h2>\n<ul>\n`;
    relics.forEach(r => {
      const rName = typeof r === 'string' ? r : r?.name;
      const rNote = typeof r === 'object' ? r?.note : '';
      const relicRoute = `/gallery/hsr/relic/${encodeURIComponent(rName)}`;
      const relicLabel = globalSitemapRouteSet.has(relicRoute)
        ? `<a href="${relicRoute}">${escapeHtml(rName)}</a>`
        : escapeHtml(rName);
      html += `<li>${relicLabel}${rNote ? ` — ${escapeHtml(rNote)}` : ''}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // 차원 장신구
  const ornaments = guide?.bestOrnaments || guide?.variants?.[0]?.bestOrnaments;
  if (ornaments && Array.isArray(ornaments) && ornaments.length > 0) {
    html += `<h2>추천 차원 장신구 세트</h2>\n<ul>\n`;
    ornaments.forEach(o => {
      const oName = typeof o === 'string' ? o : o?.name;
      const oNote = typeof o === 'object' ? o?.note : '';
      const ornamentRoute = `/gallery/hsr/ornament/${encodeURIComponent(oName)}`;
      const ornamentLabel = globalSitemapRouteSet.has(ornamentRoute)
        ? `<a href="${ornamentRoute}">${escapeHtml(oName)}</a>`
        : escapeHtml(oName);
      html += `<li>${ornamentLabel}${oNote ? ` — ${escapeHtml(oNote)}` : ''}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // 목표 스탯
  const targetStats = guide?.targetStats || guide?.variants?.[0]?.targetStats;
  if (targetStats && Array.isArray(targetStats) && targetStats.length > 0) {
    html += `<h2>목표 육성 수치 (종결 스탯)</h2>\n<ul>\n`;
    targetStats.forEach(ts => {
      if (ts && ts.label) {
        html += `<li><strong>${escapeHtml(ts.label)}:</strong> ${escapeHtml(ts.value || '')}${ts.note ? ` — ${escapeHtml(ts.note)}` : ''}</li>\n`;
      }
    });
    html += `</ul>\n`;
  }

  // 유물 부위별 주옵션
  const mainStats = guide?.mainStats || guide?.variants?.[0]?.mainStats;
  if (mainStats && typeof mainStats === 'object') {
    html += `<h2>유물 부위별 주옵션</h2>\n<ul>\n`;
    if (mainStats.body) html += `<li><strong>바디:</strong> ${escapeHtml(Array.isArray(mainStats.body) ? mainStats.body.join(' / ') : mainStats.body)}</li>\n`;
    const boots = mainStats.feet || mainStats.boots;
    if (boots) html += `<li><strong>신발:</strong> ${escapeHtml(Array.isArray(boots) ? boots.join(' / ') : boots)}</li>\n`;
    if (mainStats.sphere) html += `<li><strong>차원구:</strong> ${escapeHtml(Array.isArray(mainStats.sphere) ? mainStats.sphere.join(' / ') : mainStats.sphere)}</li>\n`;
    if (mainStats.rope) html += `<li><strong>연결줄:</strong> ${escapeHtml(Array.isArray(mainStats.rope) ? mainStats.rope.join(' / ') : mainStats.rope)}</li>\n`;
    html += `</ul>\n`;
  }

  // 부옵션
  const subStats = guide?.subStats || guide?.variants?.[0]?.subStats;
  if (subStats && Array.isArray(subStats) && subStats.length > 0) {
    html += `<h2>유물 추천 부옵션 우선순위</h2>\n<p>${escapeHtml(subStats.join(' > '))}</p>\n`;
  }

  const skillPriority = guide?.skillPriority || guide?.variants?.[0]?.skillPriority;
  if (Array.isArray(skillPriority) && skillPriority.length > 0) {
    html += `<h2>스킬 레벨업 우선순위</h2>\n<p>${escapeHtml(skillPriority.join(' > '))}</p>\n`;
  }

  if (guide?.recommendedEidolon) {
    html += `<h2>추천 성혼 돌파</h2>\n<p><strong>효율 구간:</strong> ${escapeHtml(guide.recommendedEidolon)}</p>\n`;
  }
  if (Array.isArray(guide?.eidolonEfficiency) && guide.eidolonEfficiency.length > 0) {
    html += `<table><thead><tr><th>성혼</th><th>영향도</th><th>효율</th><th>핵심 효과</th></tr></thead><tbody>\n`;
    guide.eidolonEfficiency.forEach(e => {
      const efficiency = e.efficiency3 || e.efficiency1 || '';
      html += `<tr><th>E${escapeHtml(e.level)}</th><td>${escapeHtml(e.impact || '')}</td><td>${escapeHtml(efficiency)}</td><td>${escapeHtml(e.description || '')}</td></tr>\n`;
    });
    html += `</tbody></table>\n`;
  }

  const matchedParties = getHsrPartiesForCharacter(name, id, hsrPartiesList || []);
  if (matchedParties.length > 0) {
    html += `<h2>추천 파티 조합</h2>\n`;
    matchedParties.forEach(party => {
      const members = (party.members || []).map(member => {
        const memberId = globalHsrNameToIdMap.get(member.trim()) || globalHsrNameToIdMap.get(member);
        const route = memberId ? `/gallery/hsr/character/${encodeURIComponent(memberId)}` : '';
        return route && globalSitemapRouteSet.has(route)
          ? `<a href="${route}">${escapeHtml(member)}</a>`
          : escapeHtml(member);
      }).join(', ');
      html += `<section><h3>${escapeHtml(party.name)}</h3><p>${members}</p>${party.description ? `<p>${escapeHtml(party.description)}</p>` : ''}</section>\n`;
    });
  }

  if (Array.isArray(guide?.synergyCharacters) && guide.synergyCharacters.length > 0) {
    html += `<h2>추천 파티 캐릭터</h2>\n<ul>\n`;
    guide.synergyCharacters.forEach(member => {
      const memberName = typeof member === 'string' ? member : member?.name;
      if (!memberName) return;
      const memberRole = typeof member === 'object' ? member?.role : '';
      const memberId = globalHsrNameToIdMap.get(memberName.trim()) || globalHsrNameToIdMap.get(memberName);
      const route = memberId ? `/gallery/hsr/character/${encodeURIComponent(memberId)}` : '';
      const label = route && globalSitemapRouteSet.has(route)
        ? `<a href="${route}">${escapeHtml(memberName)}</a>`
        : escapeHtml(memberName);
      html += `<li>${label}${memberRole ? ` — ${escapeHtml(memberRole)}` : ''}</li>\n`;
    });
    html += `</ul>\n`;
  }

  const analysis = guide?.analysis?.status === 'published' ? guide.analysis : null;
  if (analysis) {
    html += `<section id="rira-analysis"><h2>RIRA 캐릭터 분석</h2>\n`;
    html += `<p><strong>역할:</strong> ${escapeHtml(analysis.role || '')} | <strong>분석 기준:</strong> ${escapeHtml(analysis.standard || '')} | <strong>최근 검토:</strong> ${escapeHtml(analysis.reviewedAt || '')}</p>\n`;
    html += `<h3>RIRA 한줄평</h3><p>${escapeHtml(analysis.summary || '')}</p>\n`;
    if (Array.isArray(analysis.strengths) && analysis.strengths.length > 0) {
      html += `<h3>장점</h3><ul>${analysis.strengths.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>\n`;
    }
    if (Array.isArray(analysis.weaknesses) && analysis.weaknesses.length > 0) {
      html += `<h3>주의점</h3><ul>${analysis.weaknesses.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>\n`;
    }
    if (analysis.teamPrinciple) {
      html += `<h3>파티 구성 원리</h3><p>${escapeHtml(analysis.teamPrinciple)}</p>\n`;
    }
    html += renderGuideGearReasons(analysis.gear);
    if (analysis.gameplay?.overview) {
      html += `<h3>기본 운용법</h3><p>${escapeHtml(analysis.gameplay.overview)}</p>\n`;
    }
    if (Array.isArray(analysis.gameplay?.rotation) && analysis.gameplay.rotation.length > 0) {
      html += `<ol>${analysis.gameplay.rotation.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>\n`;
    }
    if (Array.isArray(analysis.gameplay?.tips) && analysis.gameplay.tips.length > 0) {
      html += `<h3>운용 핵심</h3><ul>${analysis.gameplay.tips.map(tip => `<li>${escapeHtml(tip)}</li>`).join('')}</ul>\n`;
    }
    html += `</section>\n`;
  }

  html += `<p><a href="/gallery/hsr/character/${encodeURIComponent(id)}">${escapeHtml(name)} 캐릭터 상세 정보 보기</a></p>\n`;
  html += `<p><a href="/gallery/hsr?menu=${encodeURIComponent('공략')}">붕괴: 스타레일 전체 육성 공략 보기</a></p>\n`;

  html += `</article>`;
  return html;
}

function generateRichWwWeaponHtml(weaponName, wpId, wpNotion, recommendedChars = []) {
  let html = `<article>\n`;
  html += `<h1>${escapeHtml(weaponName)}</h1>\n`;

  const rarity = wpNotion?.rarity || (wpId?.includes('wp-5') ? 5 : wpId?.includes('wp-4') ? 4 : wpId?.includes('wp-3') ? 3 : '');
  const type = wpNotion?.type || (wpId?.includes('-bb-') ? '대검' : wpId?.includes('-sw-') ? '직검' : wpId?.includes('-ps-') ? '권총' : wpId?.includes('-ga-') ? '권갑' : wpId?.includes('-rc-') ? '증폭기' : '무기');
  html += `<p><strong>분류:</strong> ${rarity ? rarity + '성 ' : ''}${escapeHtml(type)} | <strong>게임:</strong> 명조: 워더링 웨이브</p>\n`;

  // Skill Name & Description
  const skillName = wpNotion?.skillName || (wpId ? wwWeaponKoData[`weapon.${wpId}.skillName`] : '') || '';
  const skillDesc = wpNotion?.skillDescription || (wpId ? wwWeaponKoData[`weapon.${wpId}.skillDescription`] : '') || '';
  if (skillName || skillDesc) {
    html += `<h2>무기 스킬: ${escapeHtml(skillName)}</h2>\n`;
    if (skillDesc) html += `<p>${richText(skillDesc)}</p>\n`;
  }

  // Recommended Resonators
  if (recommendedChars.length > 0) {
    html += `<h2>${escapeHtml(weaponName)} 추천 착용 공명자</h2>\n<ul>\n`;
    recommendedChars.forEach(rc => {
      const rankStr = rc.rank ? `<strong>[${rc.rank}순위]</strong> ` : '';
      const noteStr = rc.note ? `: ${escapeHtml(rc.note)}` : '';
      const guideRoute = `/gallery/ww/character/${encodeURIComponent(rc.charId)}/guide`;
      const charRoute = `/gallery/ww/character/${encodeURIComponent(rc.charId)}`;
      let linkHtml = escapeHtml(rc.charName);
      if (globalSitemapRouteSet.has(guideRoute)) {
        linkHtml = `<a href="${guideRoute}">${escapeHtml(rc.charName)} 종결 공략</a>`;
      } else if (globalSitemapRouteSet.has(charRoute)) {
        linkHtml = `<a href="${charRoute}">${escapeHtml(rc.charName)} 캐릭터 정보</a>`;
      }
      html += `<li>${rankStr}${linkHtml}${noteStr}</li>\n`;
    });
    html += `</ul>\n`;
  }

  // Growth Stats
  if (wpNotion?.growthStats) {
    html += `<h2>레벨별 성장 스탯</h2>\n<pre>${escapeHtml(String(wpNotion.growthStats).replace(/\*\*/g, ''))}</pre>\n`;
  }

  // Ascension Materials
  if (wpNotion?.ascensionMaterials) {
    html += `<h2>돌파 및 육성 재료</h2>\n<p>${richText(wpNotion.ascensionMaterials)}</p>\n`;
  }

  // Obtain
  if (wpNotion?.obtain) {
    html += `<h2>획득 방법</h2>\n<p>${escapeHtml(wpNotion.obtain)}</p>\n`;
  }

  // Story
  const story = wpNotion?.weaponStory || (wpId ? wwWeaponKoData[`weapon.${wpId}.description`] : '') || '';
  if (hasPublishableText(story)) {
    html += `<h2>무기 스토리</h2>\n<p>${richText(story)}</p>\n`;
  }

  html += `<p><a href="/gallery/ww">명조 무기 도감 목록으로 이동</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateHsrLightconeHtml(lc, recommendedChars = []) {
  let html = `<article>\n`;
  html += `<h1>붕괴: 스타레일 ${escapeHtml(lc.name)} 상세 스탯 및 추천 캐릭터</h1>\n`;
  html += `<p><strong>운명의 길:</strong> ${escapeHtml(lc.path || '')} | <strong>희귀도:</strong> ${escapeHtml(lc.rarity || 5)}성 | <strong>출시 버전:</strong> v${escapeHtml(lc.releaseVersion || '1.0')}</p>\n`;

  if (lc.baseStats) {
    html += `<h2>Lv.80 기초 스탯</h2>\n<ul>\n`;
    if (lc.baseStats.hp) html += `<li><strong>기초 HP:</strong> ${escapeHtml(lc.baseStats.hp)}</li>\n`;
    if (lc.baseStats.atk) html += `<li><strong>기초 공격력:</strong> ${escapeHtml(lc.baseStats.atk)}</li>\n`;
    if (lc.baseStats.def) html += `<li><strong>기초 방어력:</strong> ${escapeHtml(lc.baseStats.def)}</li>\n`;
    html += `</ul>\n`;
  }

  if (lc.skill) {
    html += `<h2>광추 스킬: ${escapeHtml(lc.skill.name || '')}</h2>\n`;
    html += `<p>${richText(lc.skill.description || '')}</p>\n`;
  }

  if (recommendedChars.length > 0) {
    html += `<h2>${escapeHtml(lc.name)} 추천 장착 캐릭터</h2>\n<ul>\n`;
    recommendedChars.forEach(rc => {
      const rankStr = rc.rank ? `<strong>[${rc.rank}순위]</strong> ` : '';
      const noteStr = rc.note ? `: ${escapeHtml(rc.note)}` : '';
      const guideRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}/guide`;
      const charRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}`;
      let linkHtml = escapeHtml(rc.charName);
      if (globalSitemapRouteSet.has(guideRoute)) {
        linkHtml = `<a href="${guideRoute}">${escapeHtml(rc.charName)} 종결 공략</a>`;
      } else if (globalSitemapRouteSet.has(charRoute)) {
        linkHtml = `<a href="${charRoute}">${escapeHtml(rc.charName)} 캐릭터 정보</a>`;
      }
      html += `<li>${rankStr}${linkHtml}${noteStr}</li>\n`;
    });
    html += `</ul>\n`;
  }

  if (lc.ascensionMaterials && Array.isArray(lc.ascensionMaterials) && lc.ascensionMaterials.length > 0) {
    html += `<h2>승급 단계별 필요 재료</h2>\n<ul>\n`;
    lc.ascensionMaterials.forEach(m => {
      const itemsStr = (m.items || []).map(it => `${it.name} x${it.count}`).join(', ');
      html += `<li><strong>Lv.${m.level} 돌파:</strong> ${escapeHtml(itemsStr)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  if (hasPublishableText(lc.story)) {
    html += `<h2>광추 스토리</h2>\n<p>${richText(lc.story)}</p>\n`;
  }

  html += `<p><a href="/gallery/hsr">붕괴: 스타레일 광추 도감으로 돌아가기</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateHsrRelicHtml(relic, recommendedChars = []) {
  let html = `<article>\n`;
  html += `<h1>붕괴: 스타레일 ${escapeHtml(relic.name)} 유물 세트 효과 및 추천 캐릭터</h1>\n`;
  html += `<p><strong>유형:</strong> 터널 유물 | <strong>게임:</strong> 붕괴: 스타레일${relic.releaseVersion ? ` | <strong>출시 버전:</strong> ${escapeHtml(relic.releaseVersion)}` : ''}</p>\n`;

  if (relic['2piece']) {
    html += `<h2>2세트 효과</h2>\n<p>${escapeHtml(relic['2piece'])}</p>\n`;
  }
  if (relic['4piece']) {
    html += `<h2>4세트 효과</h2>\n<p>${escapeHtml(relic['4piece'])}</p>\n`;
  }
  if (Array.isArray(relic.pieces) && relic.pieces.length > 0) {
    html += `<h2>세트 구성 부위</h2>\n<ul>\n`;
    relic.pieces.forEach(p => {
      html += `<li><strong>${escapeHtml(p.type)}:</strong> ${escapeHtml(p.name)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  const twoPieceEffect = String(relic['2piece'] || '');
  const fourPieceEffect = String(relic['4piece'] || '');
  const selectionNotes = [];
  if (twoPieceEffect) {
    selectionNotes.push(`2세트는 ${twoPieceEffect.replace(/[.。]$/, '')} 효과를 바로 얻으므로, 4세트 조건을 완성하기 전 다른 2세트와 조합하는 선택지도 비교합니다.`);
  }
  if (/일반 공격/.test(fourPieceEffect)) {
    selectionNotes.push('4세트는 일반 공격을 주력으로 사용하고 전투 중 꾸준히 발동하는 캐릭터에게 적합합니다. 일반 공격 비중이 낮다면 세트 효과를 충분히 활용하기 어렵습니다.');
  } else if (/전투 스킬/.test(fourPieceEffect) || /필살기/.test(fourPieceEffect)) {
    selectionNotes.push('4세트의 전투 스킬·필살기 발동 조건과 효과 지속 시간을 실제 전투 순서에서 유지할 수 있는지 먼저 확인합니다.');
  } else if (/치유|회복/.test(fourPieceEffect)) {
    selectionNotes.push('4세트는 회복 행동의 발동 빈도와 파티 지원 효과의 유지 시간을 기준으로 선택합니다.');
  } else if (fourPieceEffect) {
    selectionNotes.push('4세트는 설명에 적힌 발동 조건을 반복해서 충족할 수 있을 때 사용합니다. 조건이 맞지 않으면 범용 2세트 조합이 더 안정적일 수 있습니다.');
  }
  if (/치명타/.test(twoPieceEffect + fourPieceEffect)) {
    selectionNotes.push('치명타 관련 효과는 치명타가 적용되는 공격을 사용하는 캐릭터가 우선입니다. 지속 피해나 격파 피해 중심 세팅은 별도 효율을 확인해야 합니다.');
  }
  if (selectionNotes.length > 0) {
    html += `<h2>${escapeHtml(relic.name)} 선택 기준</h2>\n<ul>\n`;
    selectionNotes.forEach(note => {
      html += `<li>${escapeHtml(note)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  if (recommendedChars.length > 0) {
    html += `<h2>${escapeHtml(relic.name)} 추천 착용 캐릭터</h2>\n<ul>\n`;
    recommendedChars.forEach(rc => {
      const noteStr = rc.note ? `: ${escapeHtml(rc.note)}` : '';
      const guideRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}/guide`;
      const charRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}`;
      let linkHtml = escapeHtml(rc.charName);
      if (globalSitemapRouteSet.has(guideRoute)) {
        linkHtml = `<a href="${guideRoute}">${escapeHtml(rc.charName)} 종결 세팅 공략</a>`;
      } else if (globalSitemapRouteSet.has(charRoute)) {
        linkHtml = `<a href="${charRoute}">${escapeHtml(rc.charName)} 캐릭터 정보</a>`;
      }
      html += `<li>${linkHtml}${noteStr}</li>\n`;
    });
    html += `</ul>\n`;
  } else {
    html += `<h2>추천 캐릭터 확인 방법</h2>\n<p>현재 연결된 캐릭터 세팅 공략은 없습니다. 유물 효과의 발동 조건과 캐릭터의 주력 공격 방식이 일치하는지 확인하고, 추천 세팅 데이터가 등록되면 이 페이지에 자동으로 표시됩니다.</p>\n`;
  }

  html += `<p><a href="/gallery/hsr">붕괴: 스타레일 유물 도감으로 돌아가기</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateHsrOrnamentHtml(ornament, recommendedChars = []) {
  let html = `<article>\n`;
  html += `<h1>붕괴: 스타레일 ${escapeHtml(ornament.name)} 차원 장신구 세트 효과 및 추천 캐릭터</h1>\n`;
  html += `<p><strong>유형:</strong> 차원 장신구 | <strong>게임:</strong> 붕괴: 스타레일</p>\n`;

  const setEffect = ornament.setEffect?.['2piece'] || ornament['2piece'];
  if (setEffect) {
    html += `<h2>2세트 효과</h2>\n<p>${escapeHtml(setEffect)}</p>\n`;
  }
  if (Array.isArray(ornament.pieces) && ornament.pieces.length > 0) {
    html += `<h2>장신구 구성 부위</h2>\n<ul>\n`;
    ornament.pieces.forEach(p => {
      html += `<li><strong>${escapeHtml(p.type)}:</strong> ${escapeHtml(p.name)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  const effectText = String(setEffect || '');
  const generatedTips = [];
  if (effectText) {
    generatedTips.push('차원 장신구는 차원 구체와 연결 매듭을 함께 착용하면 2세트 효과가 적용됩니다. 주 옵션을 먼저 맞춘 뒤 세트 조건과 부 옵션 손실을 비교하세요.');
  }
  if (/효과 명중/.test(effectText)) {
    generatedTips.push('효과 명중 조건은 전투 화면에서 적용되는 최종 수치를 기준으로 확인합니다. 디버프 적중이 필요하지 않은 캐릭터라면 조건을 위해 효과 명중을 과도하게 올리지 않습니다.');
  }
  if (/속도/.test(effectText)) {
    generatedTips.push('속도 조건은 캐릭터의 목표 행동 횟수와 파티 버프 적용 시점을 함께 계산합니다. 세트 발동만을 위해 의미 없는 중간 속도에 머물지 않도록 확인하세요.');
  }
  if (/치명타/.test(effectText)) {
    generatedTips.push('치명타 효과는 치명타가 적용되는 직접 피해 캐릭터에게 우선합니다. 지속 피해나 격파 피해 중심 세팅은 치명타 투자 효율을 별도로 비교해야 합니다.');
  }
  if (/격파 특수효과|격파 피해/.test(effectText)) {
    generatedTips.push('격파 관련 효과는 약점 격파를 직접 담당하거나 격파 피해를 주력으로 사용하는 캐릭터가 안정적으로 활용할 수 있습니다.');
  }
  if (/방어력/.test(effectText)) {
    generatedTips.push('방어력 효과는 방어력 계수의 보호막·피해·회복을 사용하는 캐릭터에게 우선하며, HP 계수 캐릭터와는 효율이 다릅니다.');
  }
  if (/첫 공격/.test(effectText)) {
    generatedTips.push('전투 진입 후 첫 공격까지만 유지되는 효과는 장기전의 상시 강화가 아닙니다. 첫 행동의 피해나 발동 안정성이 중요한 경우에 선택합니다.');
  }
  if (/이상일 경우|이상일 시|이상일 때/.test(effectText)) {
    generatedTips.push('수치 조건이 있는 추가 효과는 조건 미달 시 발동하지 않습니다. 조건 달성에 필요한 부 옵션과 다른 장신구의 상시 효과를 비교하세요.');
  }
  if (generatedTips.length > 0 && !ornament.guide) {
    html += `<h2>${escapeHtml(ornament.name)} 선택 기준</h2>\n<ul>\n`;
    generatedTips.forEach(tip => {
      html += `<li>${escapeHtml(tip)}</li>\n`;
    });
    html += `</ul>\n`;
  }

  if (ornament.guide) {
    html += `<h2>선택 및 활용 가이드</h2>\n`;
    if (ornament.guide.summary) {
      html += `<p>${escapeHtml(ornament.guide.summary)}</p>\n`;
    }
    if (Array.isArray(ornament.guide.bestFor) && ornament.guide.bestFor.length > 0) {
      html += `<h3>추천 대상</h3>\n<ul>\n`;
      ornament.guide.bestFor.forEach(item => {
        html += `<li>${escapeHtml(item)}</li>\n`;
      });
      html += `</ul>\n`;
    }
    if (Array.isArray(ornament.guide.selectionTips) && ornament.guide.selectionTips.length > 0) {
      html += `<h3>선택 전 확인</h3>\n<ul>\n`;
      ornament.guide.selectionTips.forEach(item => {
        html += `<li>${escapeHtml(item)}</li>\n`;
      });
      html += `</ul>\n`;
    }
  }

  if (recommendedChars.length > 0) {
    html += `<h2>${escapeHtml(ornament.name)} 추천 착용 캐릭터</h2>\n<ul>\n`;
    recommendedChars.forEach(rc => {
      const noteStr = rc.note ? `: ${escapeHtml(rc.note)}` : '';
      const guideRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}/guide`;
      const charRoute = `/gallery/hsr/character/${encodeURIComponent(rc.charId)}`;
      let linkHtml = escapeHtml(rc.charName);
      if (globalSitemapRouteSet.has(guideRoute)) {
        linkHtml = `<a href="${guideRoute}">${escapeHtml(rc.charName)} 종결 세팅 공략</a>`;
      } else if (globalSitemapRouteSet.has(charRoute)) {
        linkHtml = `<a href="${charRoute}">${escapeHtml(rc.charName)} 캐릭터 정보</a>`;
      }
      html += `<li>${linkHtml}${noteStr}</li>\n`;
    });
    html += `</ul>\n`;
  } else {
    html += `<h2>추천 캐릭터 확인 방법</h2>\n<p>현재 연결된 캐릭터 세팅 공략은 없습니다. 캐릭터가 장신구의 주 능력치와 발동 조건을 모두 활용하는지 확인하고, 추천 세팅 데이터가 등록되면 이 페이지에 자동으로 표시됩니다.</p>\n`;
  }

  html += `<p><a href="/gallery/hsr">붕괴: 스타레일 차원 장신구 도감으로 돌아가기</a></p>\n`;
  html += `</article>`;
  return html;
}

function generateNotionHtml(item) {
  const isCharacter = (item.type || '') === '캐릭터';
  const isNteCharacter = item.dbSource === 'nte_characters';
  let html = `<article>\n`;
  // NTE character pages are the character reference; the build guide is the setting page (D2).
  html += `<h1>${escapeHtml(item.name)}${isNteCharacter ? ' 캐릭터 정보' : ''}</h1>\n`;

  if (isCharacter) {
    const isNte = item.gameId === 'nte' || item.dbSource === 'nte_characters';
    const gameName = isNte ? '네버니스 투 에버니스' : '명조: 워더링 웨이브';
    const normData = {
      name: item.name,
      gameName,
      rarityStr: item.rarity ? `${item.rarity}성 ` : '',
      attributeStr: item.attribute ? `${item.attribute} 속성 ` : '',
      typeStr: item.weaponType ? `${item.weaponType} ` : '',
      briefInfo: item.briefInfo || item.content || '',
      bestGear: [],
      subGear: [],
      bestWeapons: [],
      targetStats: [],
      mainStatsStr: '',
      subStats: [],
      parties: [],
      synergyChars: []
    };
    html += generateNarrativeSummaryHtml(normData, isNteCharacter ? '캐릭터 요약' : undefined);
  }

  html += isNteCharacter ? `<h2>캐릭터 상세 정보</h2>\n` : `<h2>해당 항목의 세부 정보 및 가이드입니다.</h2>\n`;

  if (item.cost) {
    html += `<p><strong>코스트:</strong> ${escapeHtml(item.cost)}</p>\n`;
  }
  if (item.sonataSets && Array.isArray(item.sonataSets) && item.sonataSets.length > 0) {
    html += `<p><strong>소나타 이펙트:</strong> ${escapeHtml(item.sonataSets.join(', '))}</p>\n`;
  }

  const textFields = [
    'briefInfo', 'content', 'growthStats', 'skillName', 'skillDescription',
    'ascensionMaterials', 'weaponStory', 'obtain', 'citySkill', 'virailSkill',
    'basicAttack', 'ultimateSkill', 'supportSkill', 'passiveSkill1', 'passiveSkill2',
    'awakenings', 'resonance', 'glossary', 'description'
  ];

  textFields.forEach(field => {
    if (item[field] && typeof item[field] === 'string') {
      html += `<p>${richText(item[field])}</p>\n`;
    }
  });

  const isNte = item.gameId === 'nte' || item.dbSource === 'nte_characters' || item.dbSource === 'nte_arcs';
  if (isNte) {
    html += `<p><a href="/gallery/nte">이환 (NTE) 데이터베이스 허브로 돌아가기</a></p>\n`;
  }

  html += `</article>`;
  return html;
}

function generateWwEchoHtml(item) {
  const grade = item.enemyGrade || '등급 정보 없음';
  const cost = item.cost ? `${item.cost} 코스트` : '코스트 정보 없음';
  const sonataSets = Array.isArray(item.sonataSets) ? item.sonataSets.filter(Boolean) : [];
  const skillDescription = typeof item.skillDescription === 'string'
    ? item.skillDescription.replace(/([.。])(?=[가-힣A-Za-z])/g, '$1 ')
    : '';

  let html = `<article><h1>명조 ${escapeHtml(item.name)} 에코 상세 정보</h1>`;
  html += `<p>${escapeHtml(item.name)}은(는) ${escapeHtml(grade)} 등급의 ${escapeHtml(cost)} 에코입니다. 메인 에코 어빌리티와 장착 가능한 소나타 이펙트를 함께 확인해 캐릭터 세팅에 활용하세요.</p>`;
  html += `<dl><dt>에코 등급</dt><dd>${escapeHtml(grade)}</dd><dt>코스트</dt><dd>${escapeHtml(cost)}</dd><dt>이상 에코</dt><dd>${item.hasPhantom ? '존재함' : '없음'}</dd></dl>`;

  html += `<h2>${escapeHtml(item.name)} 에코 어빌리티</h2>`;
  html += skillDescription
    ? `<p>${richText(skillDescription)}</p>`
    : '<p>현재 등록된 에코 어빌리티 설명이 없습니다.</p>';

  html += '<h2>장착 가능한 소나타 이펙트</h2>';
  html += sonataSets.length > 0
    ? `<ul>${sonataSets.map(setName => `<li>${escapeHtml(setName)}</li>`).join('')}</ul>`
    : '<p>현재 등록된 소나타 이펙트 정보가 없습니다.</p>';

  if (item.enemyDescription) {
    html += `<h2>에코 설명</h2><p>${richText(item.enemyDescription)}</p>`;
  }
  if (item.enemySpecialNote) {
    html += `<p><strong>특이 사항:</strong> ${richText(item.enemySpecialNote)}</p>`;
  }

  html += `<h2>세팅에서 확인할 점</h2><p>메인 슬롯에 사용할 때는 어빌리티의 피해 유형, 변신 또는 소환 방식, 재사용 대기시간과 추가 강화 효과가 캐릭터의 주력 공격에 맞는지 확인하세요. 서브 슬롯에서는 에코 개별 효과보다 목표 소나타 세트와 코스트 조합 완성이 우선입니다.</p>`;
  html += `<p><a href="/gallery/ww">명조 에코 도감으로 돌아가기</a></p></article>`;
  return html;
}

// ---------------------------------------------------------------------
// Habitat Validation
// ---------------------------------------------------------------------

function validateAniimoHabitats(aniimoEntries) {
  console.log('\n🌿 [Habitat Validation] Validating official 14 Aniimo habitats against official species targets...');
  let hasError = false;

  OFFICIAL_ANIIMO_HABITATS.forEach(habitat => {
    const target = OFFICIAL_HABITAT_TARGETS[habitat];
    const matchingEntries = aniimoEntries.filter(entry =>
      (entry.habitats || []).includes(habitat) ||
      (entry.forms || []).some(form => (form.locations || []).includes(habitat))
    );
    const count = matchingEntries.length;

    if (count === target) {
      console.log(`  ✓ ${habitat.padEnd(14)}: ${count} / ${target} 종 (일치)`);
    } else {
      hasError = true;
      console.error(`  ✕ ${habitat.padEnd(14)}: ${count} / ${target} 종 (불일치: ${count > target ? count - target + '종 초과' : target - count + '종 누락'})`);
    }
  });

  if (hasError) {
    throw new Error('❌ Aniimo habitat validation failed! Check aniimo.json habitat mappings against official targets.');
  }
  console.log('✅ All 14 official habitats verified with 100% exact species counts!\n');
}

// ---------------------------------------------------------------------
// Main Execution
// ---------------------------------------------------------------------

function runPrerender() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    console.error('❌ dist/index.html not found! Run `vite build` first.');
    process.exit(1);
  }

  const aniimoValidationEntries = fs.existsSync(ANIIMO_DATA_FILE) ? JSON.parse(fs.readFileSync(ANIIMO_DATA_FILE, 'utf8')) : [];
  validateAniimoHabitats(aniimoValidationEntries);

  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  // 공지는 사이트맵에서 빠졌지만(짧은 안내라 noindex) 방문자용 초기 HTML은 계속 만든다.
  const sitemapRoutes = [...new Set([...getSitemapRoutes(), ...getNoticeRoutes()])];
  const sitemapRouteSet = new Set(sitemapRoutes);
  globalSitemapRouteSet = sitemapRouteSet;
  initGlobalCharacterMaps();
  let count = 0;

  console.log('🚀 Starting Static Meta Injection for Prerendering...');

  const homeGameStats = {
    hsr: {
      characters: sitemapRoutes.filter(route => /^\/gallery\/hsr\/character\/[^/]+$/.test(route)).length,
      guides: sitemapRoutes.filter(route => /^\/gallery\/hsr\/character\/[^/]+\/guide$/.test(route)).length
    },
    ww: {
      characters: sitemapRoutes.filter(route => /^\/gallery\/ww\/character\/[^/]+$/.test(route)).length,
      guides: sitemapRoutes.filter(route => /^\/gallery\/ww\/character\/[^/]+\/guide$/.test(route)).length
    },
    nte: {
      characters: sitemapRoutes.filter(route => /^\/gallery\/nte\/character\/[^/]+$/.test(route)).length
    },
    aniimo: {
      characters: sitemapRoutes.filter(route => /^\/gallery\/aniimo\/character\/[^/]+$/.test(route)).length
    },
    azur: {
      characters: sitemapRoutes.filter(route => /^\/gallery\/azur\/character\/[^/]+$/.test(route)).length
    }
  };

  const homeArticleHtml = `<article>
    <h1>Rira Game Hub - 서브컬쳐 게임 종합 아카이브</h1>
    <p>애니모(Aniimo), 명조(Wuthering Waves), 붕괴: 스타레일(Honkai: Star Rail), 이환(Neverness to Everness)의 정밀 캐릭터 도감, 장비 스탯, 티어표와 실전 육성 가이드를 제공합니다.</p>
    <h2>게임별 데이터베이스</h2>
    <ul>
      <li><a href="/gallery/hsr">붕괴: 스타레일 허브</a> — 캐릭터 ${homeGameStats.hsr.characters}명과 육성 공략 ${homeGameStats.hsr.guides}편, 광추·유물·차원 장신구 및 파티 조합</li>
      <li><a href="/gallery/ww">명조: 워더링 웨이브 허브</a> — 공명자 ${homeGameStats.ww.characters}명과 육성 공략 ${homeGameStats.ww.guides}편, 무기·에코 및 반주 시너지 조합</li>
      <li><a href="/gallery/nte">이환 허브</a> — 캐릭터 ${homeGameStats.nte.characters}명, 아크·카트리지·이동 수단 및 에스퍼 사이클 분석</li>
      <li><a href="/gallery/aniimo">애니모 허브</a> — 애니모 ${homeGameStats.aniimo.characters}종의 형태·진화·능력치, 9원소 상성과 공식 서식지 도감</li>
      <li><a href="/gallery/azur">아주르 프로밀리아 허브</a> — 캐릭터 ${homeGameStats.azur.characters}명의 스킬·전투 포지션, 키보 도감과 원소 상성</li>
    </ul>
    <nav aria-label="빠른 접근">
      <h2>빠른 접근</h2>
      <ul>
        <li><a href="/search">통합 검색</a> — 네 게임의 캐릭터, 장비와 공략 이름을 한 번에 검색합니다.</li>
        <li>게임별 분석 가이드 — <a href="/gallery/hsr/guides">스타레일</a>, <a href="/gallery/ww/guides">명조</a>, <a href="/gallery/nte/guides">이환</a>, <a href="/gallery/aniimo/guides">애니모</a>의 전투 시스템과 세팅 원리를 확인합니다.</li>
        <li><a href="/notices">최근 업데이트</a> — 데이터와 공략 변경 내역 및 서비스 공지를 확인합니다.</li>
      </ul>
    </nav>
    <h2>도감과 공략의 기준</h2>
    <p>도감은 캐릭터·장비·스킬의 사실 정보를 빠르게 찾는 영역이고, 세팅 가이드는 추천 장비와 목표 능력치를 정리합니다. 분석 가이드는 추천 이유, 적용 조건, 실전 운용과 대안을 별도로 설명해 데이터와 편집 판단을 구분합니다.</p>
    <p>공개된 게임 정보와 게임 내 설명을 기준으로 내용을 정리하고, 패치로 바뀐 수치와 연결 오류는 검증 후 갱신합니다. 자세한 운영 기준은 <a href="/about">사이트 소개</a>에서 확인하고 잘못된 정보는 <a href="/contact">문의하기</a>로 제보할 수 있습니다.</p>
  </article>`;

  createPrerenderedPage(
    '/',
    PAGE_TITLES.home,
    '애니모(Aniimo), 명조, 붕괴: 스타레일, 이환의 캐릭터 도감, 능력치 비교, 티어표와 육성 가이드를 한곳에서 확인하세요.',
    `${BASE_URL}/assets/brand/rira-fox.webp`,
    baseHtml,
    homeArticleHtml
  );
  count++;

  const aniimoEvolutionData = loadAniimoEvolutionConditions();
  const hsrGuidesMap = loadHsrGuidesMap();
  const hsrPartiesList = loadHsrPartiesList();
  const wwGuidesMap = loadWwGuidesMap();
  const wwPartiesList = loadWwPartiesList();
  const ntePartiesBody = generateNtePartyBody(
    validateNteParties(JSON.parse(fs.readFileSync(NTE_PARTY_FILE, 'utf8'))),
    sitemapRouteSet
  );

  // 1. WW Characters
  const wwIds = getCharacterIds(WW_CHAR_DIR);
  const wwCharacterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/ww\/character\/[^/]+$/.test(candidate));
  const wwGuideRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/ww\/character\/[^/]+\/guide$/.test(candidate));
  wwIds.forEach(id => {
    const char = parseWwCharacter(id);
    if (!char) return;
    let name = wwKoData[`character.${id}.name`] || char.name || id;
    if (name.startsWith('character.')) {
      name = char.folderName || id;
    }
    const routePath = `/gallery/ww/character/${id}`;
    const guide = wwGuidesMap.get(id) || wwGuidesMap.get(name) || (char.folderName ? wwGuidesMap.get(char.folderName) : null);
    const guideRoute = `/gallery/ww/character/${id}/guide`;
    const guideLink = guide && sitemapRouteSet.has(guideRoute)
      ? `<p><a href="${guideRoute}">${escapeHtml(name)} 종결 세팅 공략 보기</a></p>`
      : '';
    const characterSeo = getWwCharacterSeo({ name, attribute: char.attribute, weaponType: char.weaponType });
    createPrerenderedPage(
      routePath,
      characterSeo.title,
      characterSeo.description,
      getWwCharacterImageUrl(char),
      baseHtml,
      generateWwCharacterHtml(id, wwGuidesMap, wwPartiesList)
        + guideLink
        + generateAdjacentRouteNavigation(routePath, wwCharacterRoutes, '다른 명조 공명자')
    );
    count++;

    // WW 캐릭터 가이드 전용 페이지 프리렌더링
    if (guide) {
      createPrerenderedPage(
        guideRoute,
        getWwGuideSeo({ name, hasParties: wwGuideHasParties(guide), hasAnalysis: Boolean(wwGuideAnalysis[guide.id] || wwGuideAnalysis[id]) }).title,
        getWwGuideSeo({ name, hasParties: wwGuideHasParties(guide), hasAnalysis: Boolean(wwGuideAnalysis[guide.id] || wwGuideAnalysis[id]) }).description,
        getWwCharacterImageUrl(char),
        baseHtml,
        generateWwGuideHtml(id, guide, char)
          + `<p><a href="${routePath}">${escapeHtml(name)} 캐릭터 상세 정보 보기</a></p>`
          + generateAdjacentRouteNavigation(guideRoute, wwGuideRoutes, '다른 명조 공명자 공략'),
        generateGuideSchema(name, '명조: 워더링 웨이브', guideRoute, getWwCharacterImageUrl(char))
      );
      count++;
    }
  });

  // 2. HSR Characters
  const hsrIds = getCharacterIds(HSR_CHAR_DIR);
  const hsrCharacterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/hsr\/character\/[^/]+$/.test(candidate));
  const hsrGuideRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/hsr\/character\/[^/]+\/guide$/.test(candidate));
  hsrIds.forEach(id => {
    const char = parseHsrCharacter(id);
    if (!char) return;
    let name = hsrKoData[`character.${id}.name`] || char.name || id;
    if (name.startsWith('character.')) {
      name = char.folderName || id;
    }
    const routePath = `/gallery/hsr/character/${id}`;
    const guide = hsrGuidesMap.get(name) || (char.folderName ? hsrGuidesMap.get(char.folderName) : null) || hsrGuidesMap.get(id);
    const guideRoute = `/gallery/hsr/character/${id}/guide`;
    const guideLink = guide && sitemapRouteSet.has(guideRoute)
      ? `<p><a href="${guideRoute}">${escapeHtml(name)} 종결 세팅 공략 보기</a></p>`
      : '';
    createPrerenderedPage(
      routePath,
      getHsrCharacterSeo({ name, attribute: char.attribute, path: char.path }).title,
      getHsrCharacterSeo({ name, attribute: char.attribute, path: char.path }).description,
      getHsrCharacterImageUrl(char),
      baseHtml,
      generateHsrCharacterHtml(id, hsrGuidesMap, hsrPartiesList)
        + guideLink
        + generateAdjacentRouteNavigation(routePath, hsrCharacterRoutes, '다른 붕괴: 스타레일 캐릭터')
    );
    count++;

    // HSR 캐릭터 가이드 전용 페이지 프리렌더링
    if (guide) {
      createPrerenderedPage(
        guideRoute,
        getHsrGuideSeo({ name, hasParties: hsrGuideHasParties(guide, name, id, hsrPartiesList), hasAnalysis: guide?.analysis?.status === 'published' }).title,
        getHsrGuideSeo({ name, hasParties: hsrGuideHasParties(guide, name, id, hsrPartiesList), hasAnalysis: guide?.analysis?.status === 'published' }).description,
        getHsrCharacterImageUrl(char),
        baseHtml,
        generateHsrGuideHtml(id, guide, char, hsrPartiesList)
          + generateAdjacentRouteNavigation(guideRoute, hsrGuideRoutes, '다른 붕괴: 스타레일 캐릭터 공략'),
        generateGuideSchema(name, '붕괴: 스타레일', guideRoute, getHsrCharacterImageUrl(char))
      );
      count++;
    }
  });

  // 3. WW Weapons (Unified local and Notion weapons)
  const wwWeapons = getWwWeapons();
  const wwWeaponToChars = buildWwWeaponToCharactersMap();
  const notionData = getNotionData();
  const notionWeaponsMap = new Map();
  notionData.forEach(item => {
    if (item.name && item.dbSource === 'weapons') {
      notionWeaponsMap.set(item.name.trim(), item);
    }
  });

  const allWwWeapons = new Map();
  wwWeapons.forEach(wp => {
    allWwWeapons.set(wp.name.trim(), {
      name: wp.name.trim(),
      id: wp.id,
      wpNotion: notionWeaponsMap.get(wp.name.trim()) || null
    });
  });
  notionData.forEach(item => {
    if (item.name && item.dbSource === 'weapons') {
      const cleanType = item.type || '';
      if (['대검', '직검', '권총', '권갑', '증폭기', '무기'].includes(cleanType)) {
        if (!allWwWeapons.has(item.name.trim())) {
          allWwWeapons.set(item.name.trim(), {
            name: item.name.trim(),
            id: null,
            wpNotion: item
          });
        }
      }
    }
  });

  allWwWeapons.forEach(({ name, id, wpNotion }) => {
    const routePath = `/gallery/ww/weapon/${encodeURIComponent(name)}`;
    const recommendedChars = wwWeaponToChars.get(name) || [];
    const weaponSeo = getWwWeaponSeo({ name, rarity: wpNotion?.rarity, type: wpNotion?.type });
    createPrerenderedPage(
      routePath,
      weaponSeo.title,
      weaponSeo.description,
      `${CDN_URL}/ww%20images/Weapons/${encodeAssetPath(name)}.webp`,
      baseHtml,
      generateRichWwWeaponHtml(name, id, wpNotion, recommendedChars)
        + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/ww/weapon/')), '다른 명조 무기'),
      null,
      { noindex: !equipment.isIndexable('weapon', name) }
    );
    count++;
  });

  // 4. HSR Equipment (Lightcones, Relics, Ornaments)
  const { lightConeToChars, relicToChars, ornamentToChars } = buildHsrEquipmentToCharactersMap(hsrGuidesMap);

  const hsrLightcones = loadHsrLightcones();
  hsrLightcones.forEach(lc => {
    if (!lc.name) return;
    const routePath = `/gallery/hsr/lightcone/${encodeURIComponent(lc.name)}`;
    const recommendedChars = lightConeToChars.get(lc.name) || [];
    createPrerenderedPage(
      routePath,
      hsrLightconeTitle(lc.name),
      hsrLightconeDescription({ name: lc.name, rarity: lc.rarity, path: lc.path }),
      `${CDN_URL}/hsr%20images/%EA%B4%91%EC%B6%94/${encodeAssetPath(lc.name)}.webp`,
      baseHtml,
      generateHsrLightconeHtml(lc, recommendedChars)
        + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/lightcone/')), '다른 붕괴: 스타레일 광추'),
      null,
      { noindex: !equipment.isIndexable('lightcone', lc.name) }
    );
    count++;
  });

  const hsrRelics = loadHsrRelics();
  hsrRelics.forEach(relic => {
    if (!relic.name) return;
    const routePath = `/gallery/hsr/relic/${encodeURIComponent(relic.name)}`;
    const recommendedChars = relicToChars.get(relic.name) || [];
    createPrerenderedPage(
      routePath,
      hsrRelicTitle(relic.name),
      hsrRelicDescription(relic.name),
      `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      generateHsrRelicHtml(relic, recommendedChars)
        + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/relic/')), '다른 붕괴: 스타레일 유물')
    );
    count++;
  });

  const hsrOrnaments = loadHsrOrnaments();
  hsrOrnaments.forEach(ornament => {
    if (!ornament.name) return;
    const routePath = `/gallery/hsr/ornament/${encodeURIComponent(ornament.name)}`;
    const recommendedChars = ornamentToChars.get(ornament.name) || [];
    createPrerenderedPage(
      routePath,
      hsrOrnamentTitle(ornament.name),
      hsrOrnamentDescription(ornament.name),
      `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      generateHsrOrnamentHtml(ornament, recommendedChars)
        + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/ornament/')), '다른 붕괴: 스타레일 차원 장신구')
    );
    count++;
  });

  // 5. Notion Data (NTE characters, NTE arcs, WW echoes, WW guides)
  // NTE build guides by character id, so each character page links to its setting page.
  const nteBuildGuideByCharacter = new Map((fs.existsSync(GUIDE_ARTICLES_FILE) ? JSON.parse(fs.readFileSync(GUIDE_ARTICLES_FILE, 'utf8')) : [])
    .filter(article => article.gameId === 'nte' && article.status === 'published' && article.characterId)
    .map(article => [article.characterId, article]));
  notionData.forEach(item => {
    if (!item.name) return;
    if (item.dbSource === 'nte_characters') {
      const characterSeo = getNteCharacterSeo(item.name);
      const imagePath = `${CDN_URL}/nte%20images/skills/${encodeAssetPath(item.name)}/${encodeAssetPath(item.name)}.webp`;
      const routePath = characterSeo.url;

      createPrerenderedPage(
        routePath,
        characterSeo.title,
        characterSeo.description,
        imagePath,
        baseHtml,
        generateNotionHtml(item)
          + (nteBuildGuideByCharacter.has(item.id) ? `<p><a href="/gallery/nte/guides/${encodeURIComponent(nteBuildGuideByCharacter.get(item.id).slug)}"><strong>${escapeHtml(item.name)} 아크·콘솔 세팅 공략 보기</strong></a></p>` : '')
          + '<p><a href="/gallery/nte">이환 캐릭터 도감으로 돌아가기</a></p>'
          + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => /^\/gallery\/nte\/character\/[^/]+$/.test(candidate)), '다른 이환 캐릭터')
      );
      count++;
    } else if (item.dbSource === 'nte_arcs') {
      const routePath = `/gallery/nte/weapon/${encodeURIComponent(item.name)}`;
      createPrerenderedPage(
        routePath,
        nteArcTitle(item.name),
        nteArcDescription(item.name),
        `${CDN_URL}/nte%20images/arcs/${encodeAssetPath(item.name)}.webp`,
        baseHtml,
        generateNotionHtml(item)
          + generateRecommendedCharactersHtml(`${item.name} 추천 캐릭터`, getRecommendations(equipment.maps.arc, item.name), rc => `/gallery/nte/character/${encodeURIComponent(rc.charName)}`)
          + '<p><a href="/gallery/nte">이환 아크 도감으로 돌아가기</a></p>'
          + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/nte/weapon/')), '다른 이환 아크'),
        null,
        { noindex: !equipment.isIndexable('arc', item.name) }
      );
      count++;
    } else if (item.dbSource === 'ww_echoes') {
      const routePath = `/gallery/ww/echo/${encodeURIComponent(item.name)}`;
      createPrerenderedPage(
        routePath,
        wwEchoTitle(item.name),
        wwEchoDescription(item.name),
        `${BASE_URL}/assets/brand/rira-fox.webp`,
        baseHtml,
        generateWwEchoHtml(item)
          + generateRecommendedCharactersHtml(`${item.name} 추천 착용 공명자`, getRecommendations(equipment.maps.echo, item.name), rc => `/gallery/ww/character/${encodeURIComponent(rc.charId)}`)
          + generateAdjacentRouteNavigation(routePath, sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/ww/echo/')), '다른 명조 에코'),
        null,
        { noindex: !equipment.isIndexable('echo', item.name) }
      );
      count++;
    } else if (item.dbSource === 'ww_guides') {
      const charParam = encodeURIComponent(item.id || item.name);
      const guideRoute = `/gallery/ww/character/${charParam}/guide`;
      const characterRoute = `/gallery/ww/character/${charParam}`;
      const imageUrl = `${CDN_URL}/ww%20images/characters/${encodeAssetPath(item.name)}/art01.webp`;
      const charLink = sitemapRouteSet.has(characterRoute)
        ? `<p><a href="${characterRoute}">${escapeHtml(item.name)} 캐릭터 상세 정보 보기</a></p>`
        : '';
      createPrerenderedPage(
        guideRoute,
        getWwGuideSeo({ name: item.name, hasParties: wwGuideHasParties(item), hasAnalysis: Boolean(wwGuideAnalysis[item.id]) }).title,
        getWwGuideSeo({ name: item.name, hasParties: wwGuideHasParties(item), hasAnalysis: Boolean(wwGuideAnalysis[item.id]) }).description,
        imageUrl,
        baseHtml,
        generateWwGuideHtml(item.id || item.name, item, item) + charLink
          + generateAdjacentRouteNavigation(guideRoute, wwGuideRoutes, '다른 명조 공명자 공략'),
        generateGuideSchema(item.name, '명조: 워더링 웨이브', guideRoute, imageUrl)
      );
      count++;
    }
  });

  // 5. AdSense SEO Pages (Privacy, ToS, About, Blog List)
  // Published page counts per hub, for the about page's coverage list.
  // `countRoutes('hsr/character')` counts /gallery/hsr/character/<id>; the suffix picks sub-pages such as '/guide'.
  const countRoutes = (section, suffix = '') => sitemapRoutes.filter(route => {
    const prefix = `/gallery/${section}/`;
    if (!route.startsWith(prefix)) return false;
    const rest = route.slice(prefix.length);
    return suffix ? rest.endsWith(suffix) && !rest.slice(0, -suffix.length).includes('/') : rest && !rest.includes('/');
  }).length;
  const aboutCoverageHtml = '<h2>현재 수록 범위</h2><ul>'
    + `<li>붕괴: 스타레일 — 캐릭터 ${countRoutes('hsr/character')}명(세팅 가이드 ${countRoutes('hsr/character', '/guide')}개), 광추 ${countRoutes('hsr/lightcone')}개, 유물 ${countRoutes('hsr/relic')}세트, 차원 장신구 ${countRoutes('hsr/ornament')}세트</li>`
    + `<li>명조: 워더링 웨이브 — 공명자 ${countRoutes('ww/character')}명(세팅 가이드 ${countRoutes('ww/character', '/guide')}개), 무기 ${countRoutes('ww/weapon')}개, 에코 ${countRoutes('ww/echo')}종</li>`
    + `<li>이환 — 캐릭터 ${countRoutes('nte/character')}명, 아크 ${countRoutes('nte/weapon')}개, 공략 ${countRoutes('nte/guides')}개</li>`
    + `<li>애니모 — 도감 ${countRoutes('aniimo/character')}종, 서식지 ${countRoutes('aniimo/location')}곳</li>`
    + '</ul><p>수치는 현재 공개된 상세 페이지 수이며, 새 버전의 캐릭터와 장비가 추가되면 함께 늘어납니다. 티어표와 추천 파티는 게임별 허브에서 콘텐츠와 역할을 기준으로 따로 정리합니다.</p>';
  const policyPages = [
    {
      path: '/about',
      title: PAGE_TITLES.about,
      desc: PAGE_DESCRIPTIONS.about,
      content: `<article><h1>RIRA ARCHIVE 사이트 소개</h1><p>RIRA ARCHIVE는 여러 서브컬처 게임의 도감과 공략을 한곳에서 확인할 수 있도록 직접 운영하는 비공식 팬 아카이브입니다. 게임에서 확인할 수 있는 사실 정보와 편집자의 추천·분석을 구분하고, 적용 버전과 검토 시점을 관리하며 내용을 보완합니다.</p><h2>제공하는 정보</h2><p>캐릭터와 장비 도감에는 명칭, 속성, 능력치와 스킬 효과를 정리합니다. 세팅 가이드는 장비·목표 능력치·육성 순서를 빠르게 확인할 수 있도록 구성하고, 분석 가이드는 추천 이유와 적용 조건, 실전 운용 순서와 대안을 설명합니다.</p><ul><li><a href="/gallery/hsr">붕괴: 스타레일 허브</a> — 캐릭터, 광추, 유물, 차원 장신구와 세팅 공략</li><li><a href="/gallery/ww">명조: 워더링 웨이브 허브</a> — 공명자, 무기, 에코와 파티 조합</li><li><a href="/gallery/nte">이환 허브</a> — 캐릭터, 아크, 카트리지, 이동 수단과 에스퍼 사이클</li><li><a href="/gallery/aniimo">애니모 허브</a> — 형태별 도감, 진화 계보, 서식지, 성격과 원소 상성</li><li><a href="/gallery/azur">아주르 프로밀리아 허브</a> — 캐릭터 스킬과 전투 포지션, 키보 도감, 원소 상성</li></ul>${aboutCoverageHtml}<h2>정보 검수 원칙</h2><p>게임 내 설명과 공개된 패치 정보를 기준으로 데이터를 정리하고 자동 생성 결과는 검증 후 반영합니다. 확인되지 않은 내용은 사실처럼 단정하지 않으며, 패치로 달라진 수치와 공략은 우선순위에 따라 갱신합니다.</p><h2>오류 제보와 업데이트</h2><p>누락되거나 오래된 정보는 페이지의 오류 제보 기능을 통해 다시 확인하고 수정합니다. 중요한 데이터 변경과 사이트 업데이트는 <a href="/notices">공지사항</a>에 기록하며, 저작권이나 사이트 이용 관련 내용은 <a href="/contact">문의하기</a>에서 접수합니다.</p></article>`
    },
    {
      path: '/privacy',
      title: PAGE_TITLES.privacy,
      desc: PAGE_DESCRIPTIONS.privacy,
      content: `<article><h1>RIRA ARCHIVE 개인정보 처리방침</h1><p>RIRA ARCHIVE는 게임 정보 서비스를 운영하는 데 필요한 범위에서만 정보를 처리합니다.</p><h2>처리하는 정보와 이용 목적</h2><ul><li>로그인(선택): Google 또는 Discord로 로그인하면 해당 계정의 이메일 주소, 표시 이름, 프로필 이미지를 받아 로그인 유지와 작성자 표시에 사용합니다. 로그인하지 않아도 모든 정보 페이지를 이용할 수 있습니다.</li><li>리뷰·댓글(로그인 사용자): 닉네임, 평점, 작성 내용, 첨부 이미지, 작성 시각, 좋아요와 신고 기록을 게시와 운영(신고 처리 등)에 사용합니다.</li><li>방문 통계: Cloudflare Web Analytics로 페이지 조회 수, 유입 경로, 기기 유형 같은 집계 통계를 확인합니다. 이 통계 도구는 쿠키를 사용하지 않습니다.</li><li>문의: 이메일로 문의하면 답변을 위해 발신 주소와 문의 내용을 처리합니다.</li></ul><h2>쿠키와 브라우저 저장소</h2><p>쿠키는 웹사이트가 브라우저에 저장하는 작은 정보 파일입니다. 본 사이트는 언어 설정, 즐겨찾기, 최근 검색어, 화면 고정 설정을 브라우저 저장소에 보관하며, 예전 언어 주소로 들어온 경우 언어 설정을 쿠키(rira_lang)로 한 번 저장합니다. 이용자는 브라우저 설정에서 쿠키와 사이트 데이터를 확인하거나 차단·삭제할 수 있습니다.</p><h2>Google AdSense와 타사 광고</h2><p>사이트는 Google을 포함한 타사 공급업체의 광고를 게재할 수 있습니다. Google을 비롯한 타사 공급업체는 쿠키를 사용하여 이전 방문 기록을 바탕으로 광고를 게재합니다. 이용자는 <a href="https://myadcenter.google.com/" rel="noopener noreferrer">Google 내 광고 센터</a>에서 맞춤 광고를 사용 중지할 수 있습니다. 다른 타사 공급업체의 맞춤 광고용 쿠키는 <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer">aboutads.info</a>에서 사용 중지할 수 있고, Google이 파트너 사이트에서 수집한 정보를 사용하는 방식은 <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">Google 파트너 사이트 정보 사용 안내</a>에서 확인할 수 있습니다. 유럽경제지역(EEA), 영국, 스위스 방문자에게는 Google 인증 동의 관리 플랫폼(CMP)의 동의 메시지가 표시되며, 이 페이지의 "광고 동의 설정 변경" 버튼으로 선택을 바꿀 수 있습니다.</p><h2>처리 위탁과 제3자 제공</h2><p>서비스 운영을 위해 Supabase(로그인 계정 관리와 리뷰·댓글·첨부 이미지 저장), Cloudflare(웹사이트 호스팅과 방문 통계), Google(광고 게재와 Google 로그인), Discord(Discord 로그인)의 서비스를 이용하며, 이용자의 개인정보를 판매하지 않습니다. 법령에 근거한 요청이 있는 경우를 제외하고 위 목적 외로 개인정보를 제3자에게 제공하지 않습니다.</p><h2>보관과 삭제</h2><p>리뷰와 댓글은 작성자가 직접 삭제할 수 있습니다. 로그인 계정 정보와 작성한 게시물의 삭제를 원하면 아래 이메일로 요청해 주세요. 확인 후 지체 없이 처리하며, 법령에 따라 보관해야 하는 정보는 해당 기간 동안만 보관합니다.</p><h2>문의</h2><p>개인정보 처리와 관련된 문의는 <a href="mailto:rira.game.hub@gmail.com">rira.game.hub@gmail.com</a> 또는 <a href="/contact">문의하기</a>를 이용해 주세요.</p><p><strong>시행일:</strong> 2026년 11월 3일 (이전 버전: 2026년 11월 2일, 2026년 6월 5일 시행)</p></article>`
    },
    {
      path: '/tos',
      title: '이용약관 (Terms of Service)',
      desc: PAGE_DESCRIPTIONS.tos,
      content: `<article><h1>RIRA ARCHIVE 이용약관</h1><p>본 약관은 RIRA ARCHIVE가 제공하는 게임 도감, 세팅 공략, 분석 가이드와 관련 서비스의 이용 조건과 운영 원칙을 안내합니다. 사이트를 이용하면 아래 조건에 동의한 것으로 봅니다.</p><h2>서비스 성격</h2><p>RIRA ARCHIVE는 각 게임사와 공식 제휴하거나 승인을 받은 서비스가 아닌 비공식 팬 아카이브입니다. 게임 관련 이미지, 아이콘, 캐릭터와 스킬 명칭의 권리는 각 권리자에게 있으며 사이트 정보는 게임사의 공식 입장을 대변하지 않습니다.</p><h2>콘텐츠와 저작권</h2><p>사이트가 독자적으로 작성한 분석, 공략, 편집 문구와 화면 구성의 권리는 RIRA ARCHIVE에 있습니다. 이용자는 콘텐츠를 개인적인 참고 목적으로 사용할 수 있지만 영리 목적의 무단 복제, 전송, 재배포 또는 대량 수집을 할 수 없습니다.</p><h2>정보 이용과 면책</h2><p>도감과 공략은 확인 가능한 자료와 편집 판단을 바탕으로 제공되며 패치, 번역 또는 게임 환경에 따라 실제 내용과 차이가 생길 수 있습니다. 사이트 정보에 따른 캐릭터 획득, 재화 사용과 육성 결정의 결과를 보장하지 않습니다.</p><h2>광고와 외부 서비스</h2><p>사이트는 Google AdSense를 포함한 광고 서비스를 이용할 수 있으며 광고 제공 과정에서 쿠키가 사용될 수 있습니다. 자세한 처리 기준은 <a href="/privacy">개인정보 처리방침</a>에서 확인할 수 있습니다.</p><h2>서비스 변경</h2><p>데이터 갱신, 시스템 점검, 서버 장애 또는 운영상 필요에 따라 서비스의 일부가 변경되거나 일시 중단될 수 있습니다. 중요한 변경 사항은 가능한 범위에서 <a href="/notices">공지사항</a>을 통해 안내합니다.</p><h2>문의</h2><p>저작권과 서비스 이용 관련 문의는 <a href="/contact">문의하기</a>를 이용해 주세요.</p><p><strong>공고 및 시행일:</strong> 2026년 6월 15일</p></article>`
    },
    {
      path: '/contact',
      title: '문의하기 (Contact Us)',
      desc: PAGE_DESCRIPTIONS.contact,
      content: `<article><h1>RIRA ARCHIVE 문의하기</h1><p>게임 데이터 오류, 공략 내용 수정, 저작권, 제휴 및 사이트 이용과 관련된 문의를 이메일로 접수합니다. 모든 제보는 내용을 확인한 뒤 사이트 데이터와 운영 기준에 따라 검토합니다.</p><h2>접수 가능한 문의</h2><ul><li>캐릭터·장비·스킬·능력치 등 도감 데이터의 누락 또는 오류</li><li>세팅 공략과 분석 가이드의 오래된 정보 또는 적용 버전 문제</li><li>페이지 링크, 이미지, 검색과 화면 표시 오류</li><li>저작권, 개인정보 처리, 광고 및 사이트 이용 관련 문의</li></ul><h2>제보할 때 필요한 정보</h2><p>대상 게임과 캐릭터 또는 장비 이름, 문제가 발생한 페이지 주소, 현재 표시된 내용과 올바른 내용을 함께 적어 주세요. 화면 표시 문제는 사용한 기기와 브라우저, 재현 화면을 포함하면 확인에 도움이 됩니다.</p><h2>문의 이메일</h2><p><a href="mailto:rira.game.hub@gmail.com">rira.game.hub@gmail.com</a></p><p>모든 문의를 확인하지만 내용 검증과 수정 범위에 따라 답변이나 반영이 늦어질 수 있습니다. 욕설, 비방, 반복 광고와 무관한 스팸은 처리하지 않습니다.</p><p><a href="/about">사이트 운영 원칙 보기</a> · <a href="/privacy">개인정보 처리방침 보기</a></p></article>`
    },
  ];

  policyPages.forEach(page => {
    createPrerenderedPage(
      page.path,
      page.title,
      page.desc,
      `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      page.content
    );
    count++;
  });

  // 6. Blog Posts (Critical for AdSense Content Check)
  const blogPosts = getBlogPosts();
  blogPosts.forEach(post => {
    const postHtmlContent = `
      <article>
        <h1>${escapeHtml(post.title)}</h1>
        <p><strong>작성일:</strong> ${escapeHtml(post.date)} | <strong>작성자:</strong> ${escapeHtml(post.author)} | <strong>카테고리:</strong> ${escapeHtml(post.category)}</p>
        <p><em>${escapeHtml(post.excerpt)}</em></p>
        <div class="blog-content">
          ${post.content.split('\n').map(line => {
            if (line.startsWith('###')) return `<h3>${escapeHtml(line.replace(/###/g, '').trim())}</h3>`;
            if (line.trim() === '') return '<br/>';
            return `<p>${escapeHtml(line)}</p>`;
          }).join('\n')}
        </div>
      </article>
    `;

    createPrerenderedPage(
      `/blog/${post.id}`,
      post.title,
      post.excerpt,
      post.imageUrl || `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      postHtmlContent
    );
    count++;
  });

  // Withdrawn blog URLs can remain in Google's crawl queue after editorial
  // removal. Generate an explicit noindex document so the SPA fallback does
  // not make these URLs look like duplicate copies of the home page.
  const withdrawnBlogPosts = [
    'hsr-4-3-meta-analysis',
    'hsr-firefly-build-guide',
    'ww-shorekeeper-guide',
    'ww-jiyan-combat-guide',
    'hsr-acheron-analysis',
    'nte-starter-guide',
    'ww-changli-build-guide',
    'hsr-feixiao-fua-meta',
    'nte-party-building-synergy',
  ];

  withdrawnBlogPosts.forEach(slug => {
    const routePath = `/blog/${slug}`;
    const targetDir = path.join(DIST_DIR, 'blog', slug);
    fs.mkdirSync(targetDir, { recursive: true });

    let withdrawnHtml = baseHtml
      .replace(/<title>.*?<\/title>/s, '<title>검수 종료된 공략 | RIRA ARCHIVE</title>')
      .replace(/<meta name="description" content=".*?"\s*\/>/, '<meta name="description" content="사실 검수 기준을 충족하지 못해 공개가 종료된 공략입니다." />')
      .replace(/\s*<link\s+rel=["']canonical["'][^>]*>\s*/gi, '\n')
      .replace('</head>', '\n    <meta name="robots" content="noindex, nofollow" />\n  </head>');

    const startMarker = '<!-- PRERENDER_CONTENT_START -->';
    const endMarker = '<!-- PRERENDER_CONTENT_END -->';
    const startIndex = withdrawnHtml.indexOf(startMarker);
    const endIndex = withdrawnHtml.indexOf(endMarker);
    if (startIndex !== -1 && endIndex !== -1) {
      const content = `<main data-prerendered="true"><article><h1>검수 종료된 공략</h1><p>이 글은 사실 검수 기준을 충족하지 못해 공개가 종료되었습니다.</p></article></main>`;
      withdrawnHtml = `${withdrawnHtml.slice(0, startIndex + startMarker.length)}\n${content}\n    ${withdrawnHtml.slice(endIndex)}`;
    }

    fs.writeFileSync(path.join(targetDir, 'index.html'), withdrawnHtml, 'utf8');
    count++;
  });

  // 6-1. Hub-specific reviewed guides
  const nteAnalyses = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'nte-hub/data/guideAnalysis.json'), 'utf8'));
  const guideArticles = fs.existsSync(GUIDE_ARTICLES_FILE)
    ? sanitizePublicGuideData(JSON.parse(fs.readFileSync(GUIDE_ARTICLES_FILE, 'utf8')).map(article => attachNteGuideAnalysis(article, nteAnalyses))).filter(article => article.status === 'published')
    : [];
  const guideLanding = fs.existsSync(GUIDE_LANDING_FILE)
    ? JSON.parse(fs.readFileSync(GUIDE_LANDING_FILE, 'utf8'))
    : {};
  const guideGameLabels = { hsr: '붕괴: 스타레일', ww: '명조', nte: '이환', aniimo: '애니모' };
  [...new Set(guideArticles.map(article => article.gameId))].forEach(gameId => {
    const gameGuides = guideArticles.filter(article => article.gameId === gameId && !article.characterId);
    // Character build guides are listed too, so they are linked from the index and not only from each character page.
    const characterGuides = guideArticles.filter(article => article.gameId === gameId && article.characterId);
    const characterGuideHtml = characterGuides.length > 0
      ? `<section><h2>캐릭터 세팅 공략</h2><p>${characterGuides.length}편 · 캐릭터별 장비와 육성 우선순위</p><ul>${characterGuides.map(article => `<li><a href="/gallery/${gameId}/guides/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a> <small>최종 검수 ${escapeHtml(article.reviewedAt || article.publishedAt || '확인 중')}</small></li>`).join('')}</ul></section>`
      : '';
    const gameLabel = guideGameLabels[gameId] || gameId;
    const landing = guideLanding[gameId];
    const latestReviewedAt = gameGuides.map(article => article.reviewedAt || article.publishedAt).filter(Boolean).sort().at(-1) || '확인 중';
    const listHtml = gameGuides.map(article => `<li><a href="/gallery/${gameId}/guides/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a><p>${escapeHtml(article.excerpt)}</p><p><small>최종 검수 ${escapeHtml(article.reviewedAt || article.publishedAt || '확인 중')} · ${escapeHtml(formatGuideBasis(article.gameId, article.applicableVersion))}</small></p></li>`).join('');
    const criteriaHtml = landing
      ? `<section><h2>${escapeHtml(gameLabel)} 공략을 읽는 기준</h2><p>${escapeHtml(landing.intro)}</p><ol>${landing.criteria.map(criterion => `<li>${escapeHtml(criterion)}</li>`).join('')}</ol></section>`
      : '';
    const guideNavigation = {
      hsr: [['캐릭터·광추·유물 도감', '/gallery/hsr'], ['혼돈·허구 티어표', '/gallery/hsr/tierlist'], ['추천 파티 조합', '/gallery/hsr/parties'], ['전투 용어집', '/gallery/hsr/terminology']],
      ww: [['공명자·무기·에코 도감', '/gallery/ww'], ['역경의 탑 티어표', '/gallery/ww/tierlist'], ['추천 파티 조합', '/gallery/ww/parties']],
      nte: [['캐릭터·아크 도감', '/gallery/nte'], ['추천 파티 조합', '/gallery/nte/parties']],
      aniimo: [['형태별 애니모 도감', '/gallery/aniimo/characters'], ['원소 상성표', '/gallery/aniimo/type-chart'], ['성격 선택 가이드', '/gallery/aniimo/personality'], ['추천 파티 조합', '/gallery/aniimo/party-builder']]
    }[gameId] || [];
    const navigationHtml = guideNavigation.length > 0
      ? `<section><h2>공략과 함께 확인할 데이터</h2><ul>${guideNavigation.map(([label, href]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join('')}</ul><p>공략에서 제시하는 선택 기준을 확인한 뒤, 도감의 실제 수치와 현재 보유 캐릭터·장비를 대조하세요. 적용 버전이나 검수일보다 게임 업데이트가 최신이라면 변경된 수치를 먼저 확인해야 합니다.</p></section>`
      : '';
    createPrerenderedPage(
      `/gallery/${gameId}/guides`,
      `${gameLabel} 공략 모음`,
      guideListDescription(gameLabel),
      `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      `<article><p><a href="/gallery/${gameId}">${escapeHtml(gameLabel)} 허브</a></p><h1>${escapeHtml(gameLabel)} 공략</h1><p>${escapeHtml(GUIDE_REVIEW_POLICY)}</p><dl><dt>공개 공략</dt><dd>${gameGuides.length}편</dd><dt>최근 검수일</dt><dd>${escapeHtml(latestReviewedAt)}</dd></dl><h2>검수 완료된 공략</h2><ul>${listHtml}</ul>${characterGuideHtml}${criteriaHtml}${navigationHtml}</article>`
    );
    count++;
  });

  guideArticles.forEach(article => {
    const gameLabel = guideGameLabels[article.gameId] || article.gameId;
    const renderGuideInline = value => escapeHtml(value.replace(/\*\*/g, '').replace(/`/g, ''))
      .replace(/\[([^\]]+)\]\((\/[^)]+)\)/g, '<a href="$2">$1</a>');
    const contentLines = article.content.split('\n');
    const contentParts = [];
    for (let lineIndex = 0; lineIndex < contentLines.length; lineIndex++) {
      const line = contentLines[lineIndex];
      const text = line.trim();
      if (/^\|.+\|$/.test(text) && /^\|(?:\s*:?-+:?\s*\|)+$/.test((contentLines[lineIndex + 1] || '').trim())) {
        const parseCells = row => row.slice(1, -1).split('|').map(cell => cell.trim());
        const headers = parseCells(text);
        lineIndex += 2;
        const rows = [];
        while (lineIndex < contentLines.length && /^\|.+\|$/.test(contentLines[lineIndex].trim())) {
          rows.push(parseCells(contentLines[lineIndex].trim()));
          lineIndex++;
        }
        lineIndex--;
        contentParts.push(`<table><thead><tr>${headers.map(cell => `<th>${renderGuideInline(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${renderGuideInline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      } else if (text.startsWith('### ')) contentParts.push(`<h3>${renderGuideInline(text.slice(4))}</h3>`);
      else if (text.startsWith('## ')) contentParts.push(`<h2>${renderGuideInline(text.slice(3))}</h2>`);
      else if (/^\d+\.\s/.test(text)) contentParts.push(`<p>${renderGuideInline(text)}</p>`);
      else if (text.startsWith('- ')) contentParts.push(`<p>${renderGuideInline(text.slice(2))}</p>`);
      else if (text) contentParts.push(`<p>${renderGuideInline(text)}</p>`);
    }
    const contentHtml = contentParts.join('') + renderNteGuideAnalysis(article.analysis, escapeHtml);
    createPrerenderedPage(
      `/gallery/${article.gameId}/guides/${encodeURIComponent(article.slug)}`,
      article.title,
      article.excerpt,
      `${BASE_URL}/assets/brand/rira-fox.webp`,
      baseHtml,
      `<article><p><a href="/gallery/${article.gameId}">${escapeHtml(gameLabel)} 허브</a> &gt; <a href="/gallery/${article.gameId}/guides">공략</a></p><h1>${escapeHtml(article.title)}</h1><p><strong>적용 기준:</strong> ${escapeHtml(formatGuideBasis(article.gameId, article.applicableVersion))} · <strong>최종 검수:</strong> ${escapeHtml(article.reviewedAt)}</p>${contentHtml}</article>`
    );
    count++;
  });

  // 7. Ensure every indexable sitemap route has distinct initial HTML.
  // Rich pages above take precedence; this closes coverage gaps for database
  // routes such as HSR equipment and for top-level gallery pages.
  sitemapRoutes.forEach(routePath => {
    if (prerenderedRoutes.has(routePath)) return;
    const meta = getFallbackMeta(routePath);
    if (routePath === '/notices') {
      const staticNotices = loadAllNotices(ROOT_DIR);
      const latestNoticeDate = staticNotices[0]?.createdAt || '확인 중';
      const categoryLabels = { Update: '업데이트', System: '시스템', Event: '이벤트', Info: '안내' };
      const noticeListHtml = staticNotices.length > 0
        ? `<h2>최근 공지</h2><ul>${staticNotices.map(notice => `<li><a href="/notices/${encodeURIComponent(notice.id)}">${escapeHtml(notice.title)}</a><p>${escapeHtml(categoryLabels[notice.category] || notice.category)} · ${escapeHtml(notice.createdAt)}${notice.version ? ` · 버전 ${escapeHtml(notice.version)}` : ''}</p></li>`).join('')}</ul>`
        : '';
      meta.title = PAGE_TITLES.notices;
      meta.description = PAGE_DESCRIPTIONS.notices;
      meta.content = `<article>
        <h1>RIRA ARCHIVE 공지사항</h1>
        <p>${escapeHtml(meta.description)}</p>
        <dl><dt>등록 공지</dt><dd>${staticNotices.length}건</dd><dt>최근 공지일</dt><dd>${escapeHtml(latestNoticeDate)}</dd></dl>
        ${noticeListHtml}
        <h2>공지에서 확인할 수 있는 내용</h2>
        <ul>
          <li><strong>데이터 업데이트</strong> — 신규 캐릭터와 장비, 스킬, 에코, 아크 및 애니모 정보 반영 내역</li>
          <li><strong>공략 업데이트</strong> — 세팅 가이드, 분석 가이드, 티어표와 추천 파티 변경 사항</li>
          <li><strong>서비스 안내</strong> — 검색, 관리자 기능, 화면 구성과 사이트 운영 정책 변경 사항</li>
        </ul>
        <h2>게임별 최신 정보 확인</h2>
        <p>공지 목록은 최신 등록 순서로 제공되며 제목을 선택하면 적용 대상과 세부 변경 내용을 확인할 수 있습니다. 게임별 전체 데이터와 공략은 각 허브에서 이어서 확인하세요.</p>
        <nav aria-label="게임별 허브">
          <ul>
            <li><a href="/gallery/hsr">붕괴: 스타레일 허브</a></li>
            <li><a href="/gallery/ww">명조: 워더링 웨이브 허브</a></li>
            <li><a href="/gallery/nte">이환 허브</a></li>
            <li><a href="/gallery/aniimo">애니모 허브</a></li>
            <li><a href="/gallery/azur">아주르 프로밀리아 허브</a></li>
          </ul>
        </nav>
        <p>누락된 데이터나 잘못된 공략은 <a href="/contact">문의하기</a>를 통해 제보할 수 있습니다.</p>
      </article>`;
    } else if (routePath.startsWith('/notices/')) {
      const noticeId = decodeURIComponent(routePath.slice('/notices/'.length));
      const notice = loadAllNotices(ROOT_DIR).find(item => item.id === noticeId);
      if (notice) {
        const categoryLabels = { Update: '업데이트', System: '시스템', Event: '이벤트', Info: '안내', Notice: '공지' };
        // Notice bodies are Markdown from the admin editor; older ones carry an escaped
        // second bullet ("- \- text"). Render bullet blocks as lists without the markers.
        const stripBullet = line => line.replace(/^[-*]\s+(?:\\-\s*)?/, '');
        const paragraphs = String(notice.content || '')
          .split(/\n{2,}/)
          .map(block => {
            const lines = block.split('\n').map(line => line.trim()).filter(Boolean);
            if (lines.length > 0 && lines.every(line => /^[-*]\s/.test(line))) {
              return `<ul>${lines.map(line => `<li>${richText(stripBullet(line))}</li>`).join('')}</ul>`;
            }
            return `<p>${richText(block)}</p>`;
          })
          .join('');
        meta.title = noticeTitle(notice.title);
        meta.description = getNoticeDescription(notice);
        meta.content = `<article>
          <p><a href="/notices">공지사항</a></p>
          <h1>${escapeHtml(notice.title)}</h1>
          <p><strong>${escapeHtml(categoryLabels[notice.category] || notice.category)}</strong> · ${escapeHtml(notice.createdAt)}${notice.version ? ` · 버전 ${escapeHtml(notice.version)}` : ''}</p>
          ${paragraphs}
          <p><a href="/notices">전체 공지 목록으로 돌아가기</a></p>
        </article>`;
      }
    } else if (routePath === '/gallery/ww') {
      const weaponRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/ww/weapon/'));
      const echoRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/ww/echo/'));
      const characterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/ww\/character\/[^/]+$/.test(candidate));
      const guideRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/ww\/character\/[^/]+\/guide$/.test(candidate));
      const reviewedGuides = guideArticles.filter(article => article.gameId === 'ww');
      const reviewedGuideHtml = reviewedGuides.map(article => `<li><a href="/gallery/ww/guides/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a> — ${escapeHtml(article.excerpt)}</li>`).join('');
      meta.title = PAGE_TITLES.wwHub;
      meta.description = wwHubDescription();
      meta.content = `<article>
        <h1>명조: 워더링 웨이브 아카이브</h1>
        <p>${escapeHtml(meta.description)}</p>
        <dl>
          <dt>등록 공명자</dt><dd>${characterRoutes.length}명</dd>
          <dt>등록 무기</dt><dd>${weaponRoutes.length}개</dd>
          <dt>등록 에코</dt><dd>${echoRoutes.length}종</dd>
          <dt>공명자 공략</dt><dd>${guideRoutes.length}편</dd>
        </dl>
        <nav aria-label="명조 데이터베이스 카테고리">
          <h2>데이터베이스 카테고리</h2>
          <ul>
            <li><a href="/gallery/ww?menu=캐릭터">공명자 도감 (${characterRoutes.length}명)</a></li>
            <li><a href="/gallery/ww?menu=무기">무기 도감 (${weaponRoutes.length}개)</a></li>
            <li><a href="/gallery/ww?menu=에코">에코 도감 (${echoRoutes.length}종)</a></li>
            <li><a href="/gallery/ww?menu=공략">공명자 육성 공략 (${guideRoutes.length}편)</a></li>
            <li><a href="/gallery/ww/tierlist">역경의 탑 티어표</a></li>
            <li><a href="/gallery/ww/parties">추천 파티 조합</a></li>
          </ul>
        </nav>
        <section>
          <h2>명조 핵심 분석 가이드</h2>
          <p>공명자별 추천 장비를 확인하기 전에 무기 효과, 에코와 소나타, 교대 흐름을 판단하는 기준을 먼저 확인하세요.</p>
          <ul>${reviewedGuideHtml}</ul>
          <p><a href="/gallery/ww/guides">명조 분석 가이드 전체 보기</a></p>
        </section>
      </article>`;
      meta.content += generateInternalLinkList('명조 공명자 상세 도감', characterRoutes);
      meta.content += generateInternalLinkList('명조 공명자 종결 공략 가이드', guideRoutes);
      meta.content += generateInternalLinkList('명조 무기 데이터베이스', weaponRoutes);
      meta.content += generateInternalLinkList('명조 에코 도감 및 어빌리티', echoRoutes);
    } else if (routePath === '/gallery/hsr') {
      const characterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/hsr\/character\/[^/]+$/.test(candidate));
      const guideRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/hsr\/character\/[^/]+\/guide$/.test(candidate));
      const lightConeRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/lightcone/'));
      const relicRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/relic/'));
      const ornamentRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/hsr/ornament/'));
      const reviewedGuides = guideArticles.filter(article => article.gameId === 'hsr');
      const reviewedGuideHtml = reviewedGuides.map(article => `<li><a href="/gallery/hsr/guides/${encodeURIComponent(article.slug)}">${escapeHtml(article.title)}</a> — ${escapeHtml(article.excerpt)}</li>`).join('');
      meta.title = PAGE_TITLES.hsrHub;
      meta.description = hsrHubDescription();
      meta.content = `<article>
        <h1>붕괴: 스타레일 아카이브</h1>
        <p>${escapeHtml(meta.description)}</p>
        <dl>
          <dt>등록 캐릭터</dt><dd>${characterRoutes.length}명</dd>
          <dt>등록 광추</dt><dd>${lightConeRoutes.length}개</dd>
          <dt>유물 &amp; 장신구</dt><dd>${relicRoutes.length + ornamentRoutes.length}세트</dd>
          <dt>육성 공략</dt><dd>${guideRoutes.length}편</dd>
        </dl>
        <nav aria-label="스타레일 데이터베이스 카테고리">
          <h2>데이터베이스 카테고리</h2>
          <ul>
            <li><a href="/gallery/hsr?menu=캐릭터">캐릭터 도감 (${characterRoutes.length}명)</a></li>
            <li><a href="/gallery/hsr?menu=광추">광추 도감 (${lightConeRoutes.length}개)</a></li>
            <li><a href="/gallery/hsr?menu=유물%20%26%20장신구">유물 & 차원 장신구 도감 (${relicRoutes.length + ornamentRoutes.length}세트)</a></li>
            <li><a href="/gallery/hsr?menu=공략">캐릭터 육성 공략 (${guideRoutes.length}편)</a></li>
            <li><a href="/gallery/hsr/tierlist">혼돈·허구 티어표</a></li>
            <li><a href="/gallery/hsr/parties">추천 파티 조합</a></li>
          </ul>
        </nav>
        <section>
          <h2>스타레일 핵심 분석 가이드</h2>
          <p>캐릭터별 추천 세팅을 확인하기 전에 속도·행동 게이지, 피해 공식과 장비 선택 순서를 이해하면 현재 파티에 맞는 선택을 할 수 있습니다.</p>
          <ul>${reviewedGuideHtml}</ul>
          <p><a href="/gallery/hsr/guides">스타레일 분석 가이드 전체 보기</a></p>
        </section>
      </article>`;
      meta.content += generateInternalLinkList('붕괴: 스타레일 캐릭터 상세 도감', characterRoutes);
      meta.content += generateInternalLinkList('붕괴: 스타레일 캐릭터 종결 공략 가이드', guideRoutes);
      meta.content += generateInternalLinkList('붕괴: 스타레일 광추 데이터베이스', lightConeRoutes);
      meta.content += generateInternalLinkList('붕괴: 스타레일 유물 도감 (세트 효과)', relicRoutes);
      meta.content += generateInternalLinkList('붕괴: 스타레일 차원 장신구 도감 (세트 효과)', ornamentRoutes);
    } else if (routePath === '/gallery/nte') {
      const characterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/nte\/character\/[^/]+$/.test(candidate));
      const weaponRoutes = sitemapRoutes.filter(candidate => candidate.startsWith('/gallery/nte/weapon/'));
      meta.title = PAGE_TITLES.nteHub;
      meta.description = nteHubDescription();
      meta.content = `<article>
        <h1>이환 (Neverness to Everness) 아카이브</h1>
        <p>${escapeHtml(meta.description)}</p>
        <dl>
          <dt>등록 캐릭터</dt><dd>${characterRoutes.length}명</dd>
          <dt>등록 아크</dt><dd>${weaponRoutes.length}개</dd>
        </dl>
        <nav aria-label="이환 데이터베이스 카테고리">
          <h2>데이터베이스 카테고리</h2>
          <ul>
            <li><a href="/gallery/nte?menu=캐릭터">캐릭터 도감 (${characterRoutes.length}명)</a></li>
            <li><a href="/gallery/nte?menu=무기">아크 도감 (${weaponRoutes.length}개)</a></li>
            <li><a href="/gallery/nte?menu=공략">캐릭터 육성 공략</a></li>
            <li><a href="/gallery/nte/tierlist">최신 티어표</a></li>
            <li><a href="/gallery/nte/parties">추천 파티 조합</a></li>
          </ul>
        </nav>
      </article>`;
      meta.content += generateInternalLinkList('이환 캐릭터 상세 도감', characterRoutes);
      meta.content += generateInternalLinkList('이환 아크 무기 데이터베이스', weaponRoutes);
    } else if ([
      '/gallery/hsr/tierlist',
      '/gallery/hsr/parties',
      '/gallery/hsr/terminology',
      '/gallery/ww/tierlist',
      '/gallery/ww/parties',
      '/gallery/nte/parties'
    ].includes(routePath)) {
      const gameId = routePath.split('/')[2];
      const featureGameLabel = gameId === 'hsr' ? '붕괴: 스타레일' : gameId === 'ww' ? '명조' : '이환';
      const characterRoutes = sitemapRoutes.filter(candidate => new RegExp(`^/gallery/${gameId}/character/[^/]+$`).test(candidate));
      const relatedCharacters = generateInternalLinkList(
        `${featureGameLabel} 관련 캐릭터 도감`,
        characterRoutes.slice(0, 12)
      );
      const featurePages = {
        '/gallery/hsr/tierlist': {
          title: PAGE_TITLES.hsrTierlist,
          description: PAGE_DESCRIPTIONS.hsrTierlist,
          heading: '붕괴: 스타레일 엔드콘텐츠 티어표',
          body: `<h2>티어표 확인 방법</h2><p>하나의 종합 등급만 보지 않고 플레이할 콘텐츠와 캐릭터 역할을 먼저 선택하세요. 같은 캐릭터도 단일 보스, 다수전, 약점 구성과 파티 지원에 따라 평가가 달라질 수 있습니다.</p><h2>등급 해석 기준</h2><p>티어는 보유 여부나 애정도를 대신하는 절대 순위가 아닙니다. 명함 기준 성능, 요구 파티원, 전투 스킬 포인트, 약점 대응과 최근 환경을 함께 비교하는 참고 자료입니다. 캐릭터를 선택하면 상세 도감과 육성 가이드에서 광추·유물·목표 능력치와 추천 파티를 이어서 확인할 수 있습니다.</p>`
        },
        '/gallery/hsr/parties': {
          title: PAGE_TITLES.hsrParties,
          description: PAGE_DESCRIPTIONS.hsrParties,
          heading: '붕괴: 스타레일 추천 파티 조합',
          body: `<h2>파티를 고르는 순서</h2><p>주력 딜러를 선택한 뒤 필요한 버퍼·디버퍼와 생존 캐릭터를 확인하세요. 추천 조합은 캐릭터 네 명의 단순 순위가 아니라 전투 스킬 포인트, 행동 순서, 약점 격파와 핵심 강화 효과가 실제로 이어지는지를 기준으로 구성합니다.</p><h2>대체 캐릭터 활용</h2><p>정해진 조합을 모두 보유하지 않아도 같은 역할의 대체 멤버를 선택할 수 있습니다. 교체할 때는 공격력 증가처럼 보이는 수치만 비교하지 말고 디버프 수, 추가 공격 빈도, 에너지 회복, 속도 조정과 생존 안정성을 함께 확인하세요. 상세 도감과 세팅 가이드에서 각 캐릭터의 운용 조건을 먼저 확인하면 조합 오류를 줄일 수 있습니다.</p>`
        },
        '/gallery/hsr/terminology': {
          title: PAGE_TITLES.hsrTerminology,
          description: PAGE_DESCRIPTIONS.hsrTerminology,
          heading: '붕괴: 스타레일 전투 용어집',
          body: `<h2>용어집 이용 방법</h2><p>캐릭터 스킬이나 공략에서 이해하기 어려운 단어를 검색하면 의미와 적용 방식을 빠르게 확인할 수 있습니다. 비슷해 보이는 피해 증가, 받는 피해 증가, 방어력 감소와 방어력 무시는 계산 방식과 적용 대상이 다르므로 같은 효과로 판단하지 않습니다.</p><h2>전투 설명 읽는 기준</h2><p>효과의 발동 조건, 대상, 지속 턴과 중첩 가능 여부를 함께 확인하세요. 추가 공격·지속 피해·격파 피해처럼 별도 판정을 사용하는 효과는 캐릭터의 운명의 길만으로 판단하기보다 실제 스킬 설명과 추천 세팅을 교차 확인하는 것이 안전합니다. 용어 확인 후 캐릭터 상세 도감으로 이동하면 스킬과 행적 문맥에서 다시 볼 수 있습니다.</p>`
        },
        '/gallery/ww/tierlist': {
          title: PAGE_TITLES.wwTierlist,
          description: PAGE_DESCRIPTIONS.wwTierlist,
          heading: '명조 공명자 최신 티어표',
          body: `<h2>티어표 확인 방법</h2><p>공명자의 역할과 사용하려는 콘텐츠를 먼저 선택한 뒤 등급을 비교하세요. 역경의 탑은 제한 시간, 적 구성과 속성 저항의 영향을 받으므로 한 번의 종합 순위만으로 모든 전투 성능을 설명할 수 없습니다.</p><h2>평가에 포함되는 요소</h2><p>명함 기준 피해 기여도뿐 아니라 공명 해방 회전, 협주 에너지, 반주 스킬, 필드 체류 시간과 파티 조합 난도를 함께 봅니다. 높은 티어라도 요구 무기나 특정 공명자가 필요한 경우 실제 계정에서는 우선순위가 달라질 수 있습니다. 상세 도감과 공략에서 무기·에코·목표 능력치와 운용 순서를 확인한 뒤 육성 여부를 결정하세요.</p>`
        },
        '/gallery/ww/parties': {
          title: PAGE_TITLES.wwParties,
          description: PAGE_DESCRIPTIONS.wwParties,
          heading: '명조 추천 파티 조합',
          body: `<h2>파티 구성 기준</h2><p>메인 딜러의 주력 피해 유형을 정한 뒤 이를 강화하는 반주 스킬과 빠르게 협주 에너지를 채우는 공명자를 연결하세요. 힐러와 실드 역할도 단순 생존뿐 아니라 버프 유지와 교대 흐름에 영향을 줍니다.</p><h2>교대 순서와 대체 멤버</h2><p>추천 캐릭터를 보유하지 않았다면 같은 속성보다 같은 역할과 반주 효과를 우선 비교하세요. 공명 스킬·공명 해방 사용 후 다음 공명자에게 어떤 강화가 전달되는지, 버프 지속 시간 안에 주력 공격을 끝낼 수 있는지를 확인해야 합니다. 각 공명자 상세 도감과 세팅 가이드에서 에코 세트, 무기와 실제 운용 순서를 함께 확인할 수 있습니다.</p>`
        },
        '/gallery/nte/parties': {
          ...NTE_PARTY_SEO,
          body: ntePartiesBody
        }
      };
      const feature = featurePages[routePath];
      const routeFor = name => hubCharacterRoute(gameId, name);
      const dataBody = {
        '/gallery/hsr/tierlist': () => generateTierListBody(HSR_TIER_CATEGORIES, loadTierSnapshot(HSR_TIER_FILE), routeFor),
        '/gallery/hsr/parties': () => generatePartyListBody(hsrPartiesList, routeFor),
        '/gallery/ww/tierlist': () => generateTierListBody(WW_TIER_CATEGORIES, loadTierSnapshot(WW_TIER_FILE), routeFor),
        '/gallery/ww/parties': () => generatePartyListBody(wwPartiesList, routeFor),
      }[routePath];
      if (dataBody) {
        const html = dataBody();
        // An empty snapshot would bring back the thin page these rows replace.
        if (!html) throw new Error(`No tier/party rows to prerender for ${routePath}`);
        feature.body += html;
      }
      meta.title = feature.title;
      meta.description = feature.description;
      meta.content = `<article><p><a href="/gallery/${gameId}">${escapeHtml(featureGameLabel)} 허브</a></p><h1>${escapeHtml(feature.heading)}</h1><p>${escapeHtml(feature.description)}</p>${feature.body}${relatedCharacters}</article>`;
    } else if (routePath === '/gallery/aniimo') {
      const aniimoEntries = loadAniimoCatalog(ROOT_DIR);
      const locations = [...OFFICIAL_ANIIMO_HABITATS, ...getWaveLocations(aniimoEntries).map(location => location.name)];
      const formCount = aniimoEntries.reduce((total, item) => total + (item.forms || []).length, 0);
      meta.title = PAGE_TITLES.aniimoHub;
      meta.description = aniimoHubDescription({ entries: aniimoEntries.length, locations: locations.length });
      meta.content = `<article><h1>애니모 허브</h1><p>${escapeHtml(meta.description)}</p><dl><dt>등록 애니모</dt><dd>${aniimoEntries.length}종</dd><dt>형태 데이터</dt><dd>${formCount}개</dd><dt>원소 상성</dt><dd>9종</dd><dt>공식 서식지</dt><dd>${locations.length}곳</dd></dl><h2>애니모 데이터베이스</h2><nav aria-label="애니모 데이터베이스 메뉴"><ul><li><a href="/gallery/aniimo/characters">애니모 도감·능력치 비교</a> — 원소, 포지션과 서식지로 검색하고 최대 3종의 능력치를 비교합니다.</li><li><a href="/gallery/aniimo/type-chart">애니모 원소 상성표·약점 계산</a> — 9개 원소의 공격 배율과 복합 원소 대응 방법을 확인합니다.</li><li><a href="/gallery/aniimo/personality">애니모 성격 추천·MBTI 효과</a> — 8개 성격이 전투와 홈 능력에 주는 효과를 역할별로 비교합니다.</li><li><a href="/gallery/aniimo/party-builder">애니모 파티 추천</a> — 형태와 역할을 반영한 4인 조합, 핵심 시너지와 대체 멤버를 확인합니다.</li><li><a href="/gallery/aniimo/locations">애니모 서식지 도감</a> — 공식 ${locations.length}개 서식지별 출현 애니모와 지역 형태를 찾습니다.</li></ul></nav><h2>처음 이용하는 방법</h2><p>먼저 도감에서 육성하거나 포획할 애니모를 선택하고 상세 페이지에서 형태별 능력치, 특성, 스킬과 진화 계보를 확인하세요. 같은 애니모라도 선택한 형태에 따라 이미지와 전투 데이터, 출현 지역이 달라질 수 있습니다.</p><p>전투 준비 단계에서는 상대 원소에 맞는 상성을 확인한 뒤 공격·지원·방어 역할이 겹치지 않도록 파티 추천을 살펴보세요. 성격 가이드는 주력 능력치와 홈 능력을 고를 때 참고할 수 있습니다.</p><p><a href="https://www.aniimo.com/ko">애니모 공식 사이트</a></p></article>`;
    } else if (routePath === '/gallery/aniimo/characters') {
      const aniimoEntries = loadAniimoCatalog(ROOT_DIR);
      meta.title = '애니모 도감·능력치 비교기 | Aniimo 아카이브';
      meta.description = aniimoCharactersDescription(aniimoEntries.length);
      meta.content = `<article><h1>애니모 도감·능력치 비교기</h1><p>${escapeHtml(meta.description)}</p><ul>${aniimoEntries.map(item => `<li><a href="/gallery/aniimo/character/${encodeURIComponent(item.name)}">${escapeHtml(`NO.${item.number} ${item.name} · ${item.elements.join('/')} · ${item.positions.join('/')}`)}</a></li>`).join('')}</ul><p><a href="/gallery/aniimo">애니모 허브로 돌아가기</a></p></article>`;
    } else if (routePath === '/gallery/aniimo/locations') {
      const locations = OFFICIAL_ANIIMO_HABITATS;
      const waveLocations = getWaveLocations(loadAniimoCatalog(ROOT_DIR));
      const totalHabitatAppearances = locations.reduce((total, location) => total + (OFFICIAL_HABITAT_TARGETS[location] || 0), 0);
      meta.title = aniimoLocationsTitle(locations.length + waveLocations.length);
      meta.description = aniimoLocationsDescription({ habitats: locations.length, waveLocations: waveLocations.length });
      meta.content = `<article><h1>서식지별 애니모 도감</h1><p>${escapeHtml(meta.description)}</p><dl><dt>공식 서식지</dt><dd>${locations.length}곳</dd><dt>지역별 출현 기록</dt><dd>총 ${totalHabitatAppearances}건</dd></dl><h2>공식 서식지 목록</h2><ul>${locations.map(location => `<li><a href="/gallery/aniimo/location/${encodeURIComponent(location.trim().replace(/\s+/g, '-'))}">${escapeHtml(location)} · ${OFFICIAL_HABITAT_TARGETS[location]}종</a></li>`).join('')}</ul><h2>서식지 도감 이용 방법</h2><p>지역을 선택하면 그곳에서 확인되는 애니모와 출현 형태를 함께 볼 수 있습니다. 같은 애니모라도 기본 형태와 지역 형태의 외형, 원소 또는 역할이 다를 수 있으므로 포획 대상을 찾을 때는 형태 이름까지 확인하세요.</p><p>원소와 포지션을 기준으로 전체 애니모를 찾거나 능력치를 비교하려면 <a href="/gallery/aniimo/characters">애니모 도감·능력치 비교기</a>를 이용하세요. 전투 편성을 준비할 때는 <a href="/gallery/aniimo/type-chart">원소 상성표</a>와 <a href="/gallery/aniimo/party-builder">파티 추천</a>을 함께 확인할 수 있습니다.</p><p><a href="/gallery/aniimo">애니모 허브로 돌아가기</a></p></article>`;
      if (waveLocations.length) {
        const totalAppearances = totalHabitatAppearances + waveLocations.reduce((total, location) => total + location.count, 0);
        meta.content = meta.content
          .replace(`<dd>${locations.length}곳</dd>`, `<dd>${locations.length + waveLocations.length}곳</dd>`)
          .replace(`<dd>총 ${totalHabitatAppearances}건</dd>`, `<dd>총 ${totalAppearances}건</dd>`)
          .replace('</article>', `<h2>웨이브 군도 출현 지역</h2><ul>${waveLocations.map(location => `<li><a href="${aniimoLocationPath(location.name, location.regionId)}">${escapeHtml(location.name)} · ${location.count}종</a></li>`).join('')}</ul></article>`);
      }
    } else if (routePath === '/gallery/aniimo/type-chart') {
      const rows = [
        ['불', '풀·얼음', '불·물·바위·빛'], ['물', '불·바위', '물·풀·얼음·빛'],
        ['풀', '물·바위', '불·풀·빛'], ['전기', '물·바람', '전기·얼음·바위'],
        ['얼음', '물·전기', '불·얼음·바위'], ['바위', '불·얼음', '물·풀·바위·어둠'],
        ['바람', '풀·어둠', '전기·바람'], ['빛', '바람·어둠', '전기·빛'],
        ['어둠', '풀·전기·빛', '물·바람']
      ];
      meta.title = '애니모 원소 상성표·약점 계산 | 9원소 공략';
      meta.description = PAGE_DESCRIPTIONS.aniimoTypeChart;
      meta.content = `<article><h1>애니모 원소 상성표</h1><p>${escapeHtml(meta.description)}</p><h2>피해 배율 읽는 법</h2><p>표의 왼쪽은 내가 사용하는 공격 원소이고, 효과적과 저항 칸은 상대의 방어 원소입니다. 효과적이면 1.6배, 보통은 1배, 저항이면 0.625배이며 완전한 면역은 없습니다.</p><p>예를 들어 불 공격은 풀과 얼음 상대에게 1.6배로 효과적이지만, 불·물·바위·빛 상대에게는 0.625배만 적용됩니다. 같은 공격이라도 상대 원소가 바뀌면 배율이 달라지므로 공격 원소부터 찾은 뒤 오른쪽 대상을 확인하세요.</p><h2>9원소 공격 상성</h2><table><thead><tr><th>공격 원소</th><th>1.6배 효과적</th><th>0.625배 저항</th></tr></thead><tbody>${rows.map(([element, strong, resisted]) => `<tr><th>${element}</th><td>${strong}</td><td>${resisted}</td></tr>`).join('')}</tbody></table><h2>복합 원소 확인 방법</h2><p>복합 원소 상대는 두 방어 원소에 대한 배율을 곱하거나 합산하지 않습니다. 선택한 공격 원소가 각 방어 원소에 주는 결과를 따로 확인하세요. 한쪽에는 1.6배지만 다른 쪽에는 0.625배라면 완전한 우위로 보지 말고, 두 원소 모두 보통 이상인 다른 공격 원소와 비교하는 편이 안정적입니다.</p><h2>전투 준비 순서</h2><ol><li>상대가 단일 원소인지 복합 원소인지 확인합니다.</li><li>표에서 주력 애니모의 공격 원소 행을 찾습니다.</li><li>저항 0.625배가 포함되면 다른 형태나 파티원의 공격 원소를 비교합니다.</li><li>상성이 비슷하면 능력치, 스킬 역할과 파티 시너지를 함께 확인합니다.</li></ol><p>일부 특성이나 스킬은 상성 우위 여부에 따라 추가 효과가 달라질 수 있으므로 배율만으로 최종 편성을 결정하지 마세요. 현재 형태의 원소와 스킬은 상세 도감에서 함께 확인할 수 있습니다.</p><p><a href="/gallery/aniimo/characters">애니모 도감에서 형태별 원소 확인</a> · <a href="/gallery/aniimo/party-builder">추천 파티 조합 확인</a> · <a href="/gallery/aniimo">애니모 허브로 돌아가기</a></p></article>`;
    } else if (routePath === '/gallery/aniimo/personality') {
      const traits = [
        ['E / I', 'E 애착', '공격 2%·무력화 2%', '공격과 무력화를 함께 올리는 전투형 선택'],
        ['E / I', 'I 낯가림', '에너지 회복 4%', '스킬 순환과 에너지 수급이 중요한 경우'],
        ['S / N', 'S 현실', '피해 4%', '조건 없이 안정적인 피해 증가'],
        ['S / N', 'N 영감', '치명타율 5%', '스킬이나 특성에 치명타 연계가 있는 경우'],
        ['T / F', 'T 냉정', '물리 방어 6%', '물리 피해가 위협적인 콘텐츠'],
        ['T / F', 'F 배려', '마법 방어 6%', '마법 피해가 위협적인 콘텐츠'],
        ['J / P', 'J 순종', 'HP 4%', '회복량·보호막과 전체 생존력을 높일 때'],
        ['J / P', 'P 배려', '피해 감소 4%', '받는 피해를 직접 줄이고 싶을 때']
      ];
      const presets = [
        ['ESTJ', '일반 딜러', '공격·피해·물리 방어·HP를 고르게 챙기는 범용 조합'],
        ['ENTJ', '치명타 딜러', '스킬이나 특성에 치명타 관련 효과가 있을 때 N을 선택'],
        ['ISTP', '무력화', '에너지 순환과 안정적인 피해, 물리 방어와 피해 감소를 중시'],
        ['ISTJ', '에너지·지원', '에너지 회복과 안정적인 생존을 우선하는 지원형 기준']
      ];
      meta.title = '애니모 성격 추천·MBTI 효과 | 전투·홈 공략';
      meta.description = PAGE_DESCRIPTIONS.aniimoPersonality;
      meta.content = `<article><h1>애니모 성격 선택 가이드</h1><p>${escapeHtml(meta.description)}</p><p>성격은 E/I, S/N, T/F, J/P 네 축에서 하나씩 선택되어 네 가지 전투 보너스가 동시에 적용됩니다. 성격 이름만 보지 말고 현재 형태의 포지션과 스킬 조건에 맞는 효과를 조합하세요.</p><h2>성격 8종 효과</h2><table><thead><tr><th>성격 축</th><th>성격</th><th>전투 보너스</th><th>추천 상황</th></tr></thead><tbody>${traits.map(([axis, trait, effect, use]) => `<tr><td>${axis}</td><th>${trait}</th><td>${effect}</td><td>${use}</td></tr>`).join('')}</tbody></table><h2>역할별 추천 조합</h2><ul>${presets.map(([code, role, summary]) => `<li><strong>${code} · ${role}</strong> — ${summary}</li>`).join('')}</ul><h2>선택할 때 확인할 점</h2><p>치명타 전용 연계가 없다면 S의 피해 증가가 안정적이고, 치명타 관련 스킬이나 특성이 명확한 형태는 N을 고려합니다. T와 F는 고정 정답이 아니라 상대의 물리·마법 피해 유형에 맞춰 선택합니다. J는 HP 기반 회복·보호막과 범용 생존에, P는 받는 피해를 직접 낮추는 데 적합합니다.</p><p>홈에서는 성격에 대응하는 시설의 작업 효율이 증가하는 것으로 알려져 있으므로 전투용과 홈 상주용 개체를 구분하는 편이 좋습니다. 성격 변경 기능은 확인됐지만 필요한 재료와 지정 변경 가능 여부는 확정 정보가 부족하므로 희귀 개체의 변경을 서두르지 마세요.</p><p><a href="/gallery/aniimo/characters">애니모 도감에서 형태별 추천 확인</a> · <a href="/gallery/aniimo/party-builder">추천 파티 조합 확인</a> · <a href="/gallery/aniimo">애니모 허브로 돌아가기</a></p></article>`;
    } else if (routePath === '/gallery/aniimo/party-builder') {
      let partyListHtml = '';
      let partySummaryHtml = '';
      try {
        const aniimoEntries = loadAniimoCatalog(ROOT_DIR);
        const parties = fs.existsSync(ANIIMO_PARTIES_FILE) ? JSON.parse(fs.readFileSync(ANIIMO_PARTIES_FILE, 'utf8')) : [];
        if (parties.length > 0) {
          const totalMembers = parties.reduce((total, party) => total + (party.members || []).length, 0);
          const categories = [...new Set(parties.map(party => party.category).filter(Boolean))];
          partySummaryHtml = `<dl><dt>등록 추천 파티</dt><dd>${parties.length}개</dd><dt>등록 조합원</dt><dd>${totalMembers}자리</dd><dt>분류</dt><dd>${escapeHtml(categories.join(' · '))}</dd></dl>`;
          const partiesHtml = parties.map(party => {
            const membersHtml = party.members.map(member => {
              const entry = aniimoEntries.find(candidate => !candidate.regionId && candidate.number === member.number);
              if (!entry) return '';
              const form = entry.forms.find(candidate => candidate.key === member.formKey) || entry.forms[0];
              const query = form?.key && form.key !== 'basic-form' ? `?form=${encodeURIComponent(form.key)}` : '';
              const formLabel = form?.label ? ` · ${form.label}` : '';
              const combatProfile = [...(form?.elements || []), ...(form?.positions || [])].join(' · ');
              return `<li><strong>${escapeHtml(member.role)}</strong> — <a href="/gallery/aniimo/character/${encodeURIComponent(entry.name)}${query}">${escapeHtml(`${entry.name}${formLabel}`)}</a>${combatProfile ? ` <small>(${escapeHtml(combatProfile)})</small>` : ''}</li>`;
            }).join('');
            const tags = Array.isArray(party.tags) && party.tags.length > 0 ? `<p><strong>추천 대상:</strong> ${escapeHtml(party.tags.join(' · '))}</p>` : '';
            return `<section><h3>${escapeHtml(party.name)} (${escapeHtml(party.category)})</h3><p>${escapeHtml(party.description)}</p>${tags}<h4>조합원과 역할</h4><ul>${membersHtml}</ul></section>`;
          }).join('');
          partyListHtml = `<h2>추천 파티 목록</h2>${partiesHtml}`;
        }
      } catch (e) {}
      meta.title = '애니모 파티 추천 | 역할별 추천 조합';
      meta.description = PAGE_DESCRIPTIONS.aniimoPartyBuilder;
      meta.content = `<article><p><a href="/gallery/aniimo">애니모 허브</a></p><h1>애니모 파티 추천</h1><p>${escapeHtml(meta.description)}</p>${partySummaryHtml}${partyListHtml || '<h2>추천 조합 확인</h2><p>관리자가 검토한 4인 추천 조합을 분류별로 확인하고, 각 애니모의 형태별 능력과 스킬 상세 페이지로 이동할 수 있습니다.</p>'}<h2>파티를 확인하는 순서</h2><ol><li>메인 딜러를 먼저 정하고 주력 원소와 공격 방식을 확인합니다.</li><li>무력화 담당으로 공격 기회를 만들고 치유 담당으로 전투를 안정화합니다.</li><li>에너지 재생이나 지원 역할을 추가해 주력 스킬의 사용 주기를 보완합니다.</li><li>상대 원소에 저항받는 조합이면 같은 역할의 다른 원소 애니모를 비교합니다.</li></ol><p>같은 이름의 애니모도 형태에 따라 원소·포지션·특성·스킬이 달라질 수 있으므로 카드에 표시된 형태까지 일치하는지 확인하세요. 대체 멤버를 선택할 때는 종합 능력치만 비교하지 말고 원소 상성, 스킬 발동 조건과 파티에서 맡을 역할을 함께 확인합니다.</p><h2>교체할 때 유지할 기준</h2><p>메인 딜러를 바꾸면 파티의 주력 원소와 지원 효과도 함께 다시 확인해야 합니다. 치유와 에너지 재생을 동시에 제외하면 장기전 안정성이 낮아질 수 있고, 무력화 담당이 빠지면 강한 스킬을 넣을 공격 구간이 줄어들 수 있습니다.</p><p><a href="/gallery/aniimo/characters">애니모 도감에서 형태 확인</a> · <a href="/gallery/aniimo/type-chart">원소 상성표 확인</a> · <a href="/gallery/aniimo/personality">성격 선택 기준 확인</a></p></article>`;
    } else if (/^\/gallery\/aniimo\/location\//.test(routePath)) {
      const locationSlug = decodeURIComponent(koreanEntityPath(routePath).split('/').at(-1));
      const rawLocation = locationSlug.replace(/-/g, ' ').trim();
      const aniimoEntries = loadAniimoCatalog(ROOT_DIR);
      const waveLocation = getWaveLocations(aniimoEntries).find(candidate => waveLocationSlug(candidate.name) === locationSlug);
      const regionId = waveLocation?.regionId;
      const location = waveLocation?.name || OFFICIAL_ANIIMO_HABITATS.find(candidate => candidate.trim().replace(/\s+/g, '-') === locationSlug || candidate === rawLocation) || rawLocation;
      // Wave Archipelago places also list first-region Aniimo that the official dex places there.
      const appearances = aniimoEntries.filter(entry => regionId
        ? (entry.forms || []).some(form => (form.locations || []).includes(location))
        : !entry.regionId && ((entry.habitats || []).includes(location) ||
          (entry.forms || []).some(form => (form.locations || []).includes(location)))
      ).map(entry => {
        const matchingForms = (entry.forms || []).filter(form => (form.locations || []).includes(location));
        return {
          entry,
          forms: matchingForms.length > 0 ? matchingForms : entry.forms
        };
      });
      const officialCount = regionId ? appearances.length : OFFICIAL_HABITAT_TARGETS[location] || appearances.length;
      meta.title = `${location} 공식 서식지 · 서식 애니모 ${officialCount}종 | 애니모 서식지 도감`;
      meta.description = aniimoLocationDescription({ location, count: officialCount });
      const appearanceLinks = appearances.map(({ entry, forms }) => forms.map(form => {
        const query = form.key !== 'basic-form' ? `?form=${encodeURIComponent(form.key)}` : '';
        return `<li><a href="/gallery/aniimo/character/${encodeURIComponent(entry.name)}${query}">${escapeHtml(`NO.${entry.number} ${entry.name} · ${form.label}`)}</a></li>`;
      }).join('')).join('');
      const otherLocations = OFFICIAL_ANIIMO_HABITATS.filter(candidate => candidate !== location).map(candidate => `<li><a href="/gallery/aniimo/location/${encodeURIComponent(candidate.trim().replace(/\s+/g, '-'))}">${escapeHtml(candidate)}</a></li>`).join('');
      // Same overview as the app: exclusivity is only certain in the original 14 habitats.
      const regionParagraphs = regionSummaryParagraphs(summarizeRegion(appearances, form => !regionId && (form.locations || []).length > 0 && form.locations.every(loc => loc === location)));
      const regionSummaryHtml = regionParagraphs.length ? `<h2>지역 한눈에 보기</h2>${regionParagraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}<p><a href="/gallery/aniimo/type-chart">원소 상성표 전체 보기</a></p>` : '';
      meta.content = `<article><h1>${escapeHtml(location)} 공식 서식지</h1><p>${escapeHtml(meta.description)}</p>${regionSummaryHtml}${renderLocationFieldNotes(location, regionId)}<ul>${appearanceLinks}</ul><h2>다른 공식 서식지</h2><ul>${otherLocations}</ul><p><a href="/gallery/aniimo/locations">애니모 서식지 도감으로 돌아가기</a></p></article>`;
    } else if (/^\/gallery\/aniimo\/character\//.test(routePath)) {
      const name = decodeURIComponent(koreanEntityPath(routePath).split('/').at(-1));
      const aniimoEntries = loadAniimoCatalog(ROOT_DIR);
      const item = aniimoEntries.find(candidate => candidate.name === name);
      if (item) {
        meta.title = `${item.name} 능력치·스킬·진화 | 애니모 도감`;
        meta.description = aniimoCharacterDescription({ name: item.name, number: item.number });
        const aniimoCharacterRoutes = sitemapRoutes.filter(candidate => /^\/gallery\/aniimo\/character\/[^/]+$/.test(candidate));
        meta.content = generateRichAniimoCharacterHtml(item, aniimoEvolutionData)
          + generateAdjacentRouteNavigation(routePath, aniimoCharacterRoutes, '다른 애니모 도감');
      }
    } else if (routePath.startsWith('/gallery/azur')) {
      const azurMeta = getAzurPrerender(koreanEntityPath(routePath), ROOT_DIR);
      if (!azurMeta) throw new Error(`No Azur data to prerender for ${routePath}`);
      Object.assign(meta, azurMeta);
    } else if (/^\/gallery\/hsr\/(lightcone|relic|ornament)\//.test(routePath)) {
      meta.content += '<p><a href="/gallery/hsr">붕괴: 스타레일 장비 도감으로 돌아가기</a></p>';
    }
    const fallbackImage = `${BASE_URL}/assets/brand/rira-fox.webp`;
    createPrerenderedPage(
      routePath,
      meta.title,
      meta.description,
      fallbackImage,
      baseHtml,
      meta.content,
      generateHubSchema(meta.title, meta.description, routePath, fallbackImage),
      { noindex: isNoticeRoute(routePath) }
    );
    count++;
  });

  const missingRoutes = sitemapRoutes.filter(routePath => !prerenderedRoutes.has(routePath));
  if (missingRoutes.length > 0) {
    throw new Error(`Missing prerendered sitemap routes: ${missingRoutes.join(', ')}`);
  }

  // 8. No-Index Utility Pages (Search, Login, Profile, Admin)
  const noIndexPages = ['/search', '/login', '/profile', '/admin'];
  noIndexPages.forEach(routePath => {
    const targetDir = path.join(DIST_DIR, ...routePath.split('/').filter(Boolean));
    fs.mkdirSync(targetDir, { recursive: true });

    let noIndexHtml = baseHtml.replace('</head>', `
      <meta name="robots" content="noindex, nofollow" />
      <title>Rira Archive - Restricted</title>
    </head>`);

    fs.writeFileSync(path.join(targetDir, 'index.html'), noIndexHtml, 'utf8');
    count++;
  });

  // 9. Legacy redirects for Aniimo locations
  const legacyLocationRedirects = [
    { from: '/gallery/aniimo/location/초승달-만', to: '/gallery/aniimo/location/고래첨벙-해안', targetName: '고래첨벙 해안' },
    { from: '/gallery/aniimo/location/석양-해원', to: '/gallery/aniimo/location/고래첨벙-해안', targetName: '고래첨벙 해안' },
    { from: '/gallery/aniimo/location/스타폴-숲', to: '/gallery/aniimo/location/스테플-숲', targetName: '스테플 숲' },
    { from: '/gallery/aniimo/location/눈기슭-초원', to: '/gallery/aniimo/location/설산기슭-초원', targetName: '설산기슭 초원' },
    { from: '/gallery/aniimo/location/바다끝-구릉', to: '/gallery/aniimo/location/바다끝-구름', targetName: '바다끝 구름' }
  ];

  legacyLocationRedirects.forEach(({ from, to, targetName }) => {
    const targetDir = path.join(DIST_DIR, ...from.split('/').filter(Boolean));
    fs.mkdirSync(targetDir, { recursive: true });
    const canonicalUrl = `${BASE_URL}${encodeURI(to)}`;
    const redirectHtml = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <title>이동 중... - ${targetName} | Rira Game Hub</title>
  <meta name="description" content="${targetName} 공식 서식지로 이동합니다." />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta http-equiv="refresh" content="0;url=${encodeURI(to)}" />
  <meta name="robots" content="noindex, follow" />
</head>
<body>
  <h1>${targetName} 공식 서식지로 이동</h1>
  <p>공식 서식지 <a href="${encodeURI(to)}">${targetName}</a>(으)로 이동합니다.</p>
</body>
</html>`;
    fs.writeFileSync(path.join(targetDir, 'index.html'), redirectHtml, 'utf8');
    count++;
  });

  console.log(`✅ Successfully injected static meta and DOM tags for ${count} routes (${sitemapRoutes.length} sitemap routes covered)!`);
}

runPrerender();
