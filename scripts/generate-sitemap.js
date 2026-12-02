import { getLocationFieldNotes } from '../aniimo-hub/data/locationFieldNotes.js';
import fs from 'fs';
import { execFileSync } from 'child_process';
import { loadAniimoCatalog } from './lib/aniimo-catalog.js';
import { getWaveLocations, aniimoLocationPath } from './lib/aniimo-locations.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { createUnknownWebp } from './create_unknown_webp.js';
import { getHsrGuideRegistry, findRegisteredHsrGuide } from './lib/hsr-guide-routes.js';
import { attachNteGuideAnalysis } from './lib/nte-guide-analysis.js';
import { loadEquipmentRecommendations } from './lib/equipment-recommendations.js';
import { submitChangedUrlsToIndexNow } from './lib/indexnow.js';
import { loadAllNotices } from './lib/notices.js';
import { isAzurCharacterIndexable, isAzurKiboIndexable } from '../common-hub/utils/pageSeo.js';
import { GALLERY_MENU_PATHS } from './lib/gallery-menu-paths.js';
import { createSlugRegistry } from './lib/entity-slug.js';

createUnknownWebp();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const WW_CHAR_DIR = path.join(ROOT_DIR, 'ww-hub', 'data', 'characters', 'ww');
const HSR_CHAR_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'characters', 'hsr');
const HSR_GUIDE_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'guides');
const HSR_GUIDE_INDEX = path.join(ROOT_DIR, 'hsr-hub', 'data', 'guides', 'index.ts');
const HSR_LIGHTCONE_DIR = path.join(ROOT_DIR, 'hsr-hub', 'data', 'lightcones');
const HSR_RELICS_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'relics.ts');
const HSR_ORNAMENTS_FILE = path.join(ROOT_DIR, 'hsr-hub', 'data', 'ornaments.ts');
const WEAPONS_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'weapons.ts');
const NOTION_DATA_FILE = path.join(ROOT_DIR, 'common-hub', 'data', 'notion-data.json');
const ANIIMO_DATA_FILE = path.join(ROOT_DIR, 'aniimo-hub', 'data', 'aniimo.json');
const AZUR_CHARACTER_FILE = path.join(ROOT_DIR, 'azur-hub', 'data', 'characters.json');
const AZUR_KIBO_FILE = path.join(ROOT_DIR, 'azur-hub', 'data', 'kibo.json');
const GUIDE_ARTICLES_FILE = path.join(ROOT_DIR, 'common-hub', 'data', 'guideArticles.json');
const EDGE_ROUTE_MANIFEST_FILE = path.join(ROOT_DIR, 'functions', 'generated-routes.ts');
// 허브 메뉴 목록 주소(?menu= 대신 경로, 2026-12-02). 앱(common-hub/utils/galleryMenu.ts)과 같은 표를 쓴다.

function getNotionData() {
  try {
    if (!fs.existsSync(NOTION_DATA_FILE)) return [];
    const content = fs.readFileSync(NOTION_DATA_FILE, 'utf8');
    return JSON.parse(content) || [];
  } catch (error) {
    console.error('Error reading notion-data.json:', error);
    return [];
  }
}


const BASE_URL = 'https://riragamehub.com';
const CDN_URL = 'https://raw.githubusercontent.com/IZrira/riragameinfo/main';

// URL 인코딩 헬퍼 (공백을 %20으로 변환하고 괄호 등을 처리)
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
    console.error(`Error reading directory ${directory}:`, error);
    return [];
  }
}

// lastmod for file-backed pages is the date of the last commit that touched the
// file. File mtime is not used: a fresh CI checkout stamps every file with the
// build date, which would mark every page as changed on every deploy.
function git(args) {
  return execFileSync('git', args, { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 120000 }).trim();
}

function loadGitFileDates() {
  const dates = new Map();
  try {
    if (git(['rev-parse', '--is-shallow-repository']) === 'true') {
      // Cloudflare Pages clones only the commit being built. Without full history
      // every file would date to that commit, so fetch it once (the repo is small)
      // and leave lastmod out if that fails.
      if (process.env.CF_PAGES !== '1') {
        console.warn('Shallow git history: file-based lastmod values are omitted.');
        return dates;
      }
      git(['fetch', '--unshallow', '--quiet']);
    }
    let currentDate = null;
    for (const line of git(['-c', 'core.quotePath=false', 'log', '--format=%x00%cs', '--name-only']).split('\n')) {
      if (line.startsWith('\0')) currentDate = line.slice(1);
      else if (line && currentDate && !dates.has(line)) dates.set(line, currentDate);
    }
  } catch (error) {
    console.warn(`Git history unavailable, file-based lastmod values are omitted: ${error.message}`);
    dates.clear();
  }
  return dates;
}

let gitFileDates = null;
function getFileLastmod(filePath) {
  gitFileDates ??= loadGitFileDates();
  const relative = path.relative(ROOT_DIR, filePath).split(path.sep).join('/');
  return gitFileDates.get(relative) || null;
}

// HSR 캐릭터 정보 파싱
function parseHsrCharacter(id) {
  try {
    const filePath = path.join(HSR_CHAR_DIR, `${id}.ts`);
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf8');
    const folderNameMatch = content.match(/folderName:\s*["'](.*?)["']/);
    const nameMatch = content.match(/name:\s*["'](.*?)["']/);
    const fixedUrlMatch = content.match(/fixedUrl:\s*["'](.*?)["']/);
    const isTrailblazer = content.includes('isTrailblazer: true') || id.startsWith('trailblazer_');
    return {
      id,
      filePath,
      folderName: folderNameMatch ? folderNameMatch[1] : null,
      name: nameMatch ? nameMatch[1] : null,
      fixedUrl: fixedUrlMatch ? fixedUrlMatch[1] : null,
      isTrailblazer
    };
  } catch (error) {
    console.error(`Error parsing HSR character ${id}:`, error);
    return null;
  }
}

// WW 캐릭터 정보 파싱
function parseWwCharacter(id) {
  try {
    const filePath = path.join(WW_CHAR_DIR, `${id}.ts`);
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, 'utf8');
    const folderNameMatch = content.match(/folderName:\s*["'](.*?)["']/);
    const nameMatch = content.match(/name:\s*["'](.*?)["']/);
    const fixedUrlMatch = content.match(/fixedUrl:\s*["'](.*?)["']/);
    const isRover = content.includes('isRover: true') || id.startsWith('rover_');
    // Attribute 추출 (방랑자 파일명 매칭 보조용)
    const attributeMatch = content.match(/attribute:\s*["'](.*?)["']/);

    return {
      id,
      filePath,
      folderName: folderNameMatch ? folderNameMatch[1] : null,
      name: nameMatch ? nameMatch[1] : null,
      fixedUrl: fixedUrlMatch ? fixedUrlMatch[1] : null,
      isRover,
      attribute: attributeMatch ? attributeMatch[1] : '기류'
    };
  } catch (error) {
    console.error(`Error parsing WW character ${id}:`, error);
    return null;
  }
}

// HSR 가이드 존재 여부 목록 조회
function getRegisteredHsrGuides() {
  const registered = new Map();
  try {
    if (!fs.existsSync(HSR_GUIDE_INDEX)) return registered;
    const content = fs.readFileSync(HSR_GUIDE_INDEX, 'utf8');
    return getHsrGuideRegistry(content, filename =>
      fs.readFileSync(path.join(HSR_GUIDE_DIR, `${filename}.ts`), 'utf8'));
  } catch (error) {
    console.error('Error reading HSR guide index:', error);
    throw error;
  }
}

// WW 가이드 존재 여부 목록 조회
function getRegisteredWwGuides() {
  const registered = new Set();
  try {
    const notionData = getNotionData();
    notionData.forEach(item => {
      if (item.dbSource === 'ww_guides' && item.name) {
        registered.add(item.name.trim());
        if (item.id) registered.add(item.id.trim());
      }
    });
    const WW_GUIDE_FILE = path.join(ROOT_DIR, 'ww-hub', 'data', 'guides.ts');
    if (fs.existsSync(WW_GUIDE_FILE)) {
      const content = fs.readFileSync(WW_GUIDE_FILE, 'utf8');
      const idMatches = [...content.matchAll(/id:\s*["'](.*?)["']/g)];
      idMatches.forEach(m => registered.add(m[1].trim()));
    }
  } catch (error) {
    console.error('Error reading WW guide index:', error);
  }
  return registered;
}

// WW 무기 목록 추출
function getWwWeapons() {
  const weapons = [];
  try {
    if (!fs.existsSync(WEAPONS_FILE)) return weapons;
    const content = fs.readFileSync(WEAPONS_FILE, 'utf8');
    // id와 name을 한 쌍으로 찾는 정규식
    const weaponRegex = /(?:id|id\s*):\s*["'](wp-[^"']+)["']\s*,\s*(?:name|name\s*):\s*["']([^"']+)["']/g;
    let match;
    while ((match = weaponRegex.exec(content)) !== null) {
      weapons.push({
        id: match[1],
        name: match[2]
      });
    }
  } catch (error) {
    console.error('Error parsing weapons file:', error);
  }
  return weapons;
}

/** names 칸("🇺🇸 Groza", "글로벌: Colphne", "영어: Abby")에서 영어 이름을 꺼낸다. */
const englishFromNames = (names) => String(names || '').match(/(?:🇺🇸|글로벌\s*:|영어\s*:|English\s*:)\s*([^/\n]+)/)?.[1]?.trim();

/** 데이터에 있는 공식 영어 이름 표. { "gf2/character": { "그로자": "Groza" } } */
function loadEntityEnglishNames() {
  const result = {};
  const put = (kind, ko, en) => {
    if (!ko || !en) return;
    (result[kind] ||= {})[String(ko).normalize('NFC')] = String(en).trim();
  };
  // HSR 유물·장신구: 세트 이름 바로 다음 줄의 enName
  for (const [file, kind] of [[HSR_RELICS_FILE, 'hsr/relic'], [HSR_ORNAMENTS_FILE, 'hsr/ornament']]) {
    const text = fs.readFileSync(file, 'utf8');
    for (const m of text.matchAll(/^\s{4}name:\s*"([^"]+)",\s*\n\s{4}enName:\s*"([^"]+)"/gm)) put(kind, m[1], m[2]);
  }
  // 애니모: 도감 번호별 영어 이름(aniimo-hub/utils/evolutionStage.ts)과 항목의 englishName
  const aniimoNames = {};
  const evo = fs.readFileSync(path.join(ROOT_DIR, 'aniimo-hub', 'utils', 'evolutionStage.ts'), 'utf8');
  for (const m of evo.matchAll(/'(\d{3})':\s*'([^']+)'/g)) aniimoNames[m[1]] = m[2];
  for (const item of loadAniimoCatalog(ROOT_DIR)) put('aniimo/character', item.name, item.englishName || (!item.regionId ? aniimoNames[item.number] : undefined));
  // 아주르·소녀전선2: names 칸의 영어 이름
  for (const c of JSON.parse(fs.readFileSync(AZUR_CHARACTER_FILE, 'utf8'))) put('azur/character', c.name, englishFromNames(c.names));
  for (const d of JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'gf2-hub', 'data', 'dolls.json'), 'utf8'))) put('gf2/character', d.name, englishFromNames(d.names));
  return result;
}

function getTopLevelStringValues(filePath, fieldName) {
  if (!fs.existsSync(filePath)) return [];

  const content = fs.readFileSync(filePath, 'utf8');
  const fieldPattern = new RegExp(`^\\s{4}["']?${fieldName}["']?\\s*:\\s*["'](.*?)["']`, 'gm');
  return [...content.matchAll(fieldPattern)].map(match => match[1]);
}

function getHsrLightConeNames() {
  if (!fs.existsSync(HSR_LIGHTCONE_DIR)) return [];

  return fs.readdirSync(HSR_LIGHTCONE_DIR)
    .filter(file => file.endsWith('.ts') && !['index.ts', 'dataFactory.ts'].includes(file))
    .flatMap(file => getTopLevelStringValues(path.join(HSR_LIGHTCONE_DIR, file), 'name'));
}

function validateGeneratedUrls(urlList, wwCharacterIds) {
  const duplicateUrls = urlList.filter((url, index) => urlList.indexOf(url) !== index);
  if (duplicateUrls.length > 0) {
    throw new Error(`Duplicate sitemap URLs detected: ${[...new Set(duplicateUrls)].join(', ')}`);
  }

  const invalidWwCharacterUrls = urlList.filter(url => {
    const match = new URL(url).pathname.match(/^\/gallery\/ww\/character\/([^/]+)(?:\/guide)?$/);
    return match && !wwCharacterIds.has(decodeURIComponent(match[1]));
  });

  if (invalidWwCharacterUrls.length > 0) {
    throw new Error(`Invalid WW character sitemap URLs detected: ${invalidWwCharacterUrls.join(', ')}`);
  }

  const allowedPathPatterns = [
    /^\/$/,
    /^\/(?:about|privacy|tos|contact|blog|notices)$/,
    /^\/notices\/[^/]+$/,
    /^\/blog\/[^/]+$/,
    /^\/gallery\/(?:hsr|ww|nte|aniimo)\/guides(?:\/[^/]+)?$/,
    /^\/gallery\/(?:hsr|ww|nte)\/(?:characters|lightcones|relics|weapons|echoes|arcs|consoles|mobility|vehicles|character-guides|inventory)$/,
    /^\/gallery\/hsr(?:\/(?:tierlist|parties|terminology))?$/,
    /^\/gallery\/hsr\/character\/[^/]+(?:\/guide)?$/,
    /^\/gallery\/hsr\/(?:lightcone|relic|ornament)\/[^/]+$/,
    /^\/gallery\/ww(?:\/(?:tierlist|parties))?$/,
    /^\/gallery\/ww\/character\/[^/]+(?:\/guide)?$/,
    /^\/gallery\/ww\/(?:weapon|echo)\/[^/]+$/,
    /^\/gallery\/nte(?:\/parties)?$/,
    /^\/gallery\/nte\/(?:character|weapon)\/[^/]+$/,
    /^\/gallery\/aniimo(?:\/(?:characters|locations|type-chart|personality|party-builder))?$/,
    /^\/gallery\/aniimo\/character\/[^/]+$/,
    /^\/gallery\/aniimo\/location\/[^/]+$/,
    /^\/gallery\/azur(?:\/(?:characters|kibo|elements|genes))?$/,
    /^\/gallery\/azur\/character\/[^/]+$/,
    /^\/gallery\/azur\/kibo\/\d+[a-z]?$/
  ];
  const invalidRouteUrls = urlList.filter(url => {
    const pathname = new URL(url).pathname;
    return !allowedPathPatterns.some(pattern => pattern.test(pathname));
  });

  if (invalidRouteUrls.length > 0) {
    throw new Error(`Unsupported sitemap routes detected: ${invalidRouteUrls.join(', ')}`);
  }

  const uuidEntityUrls = urlList.filter(url => /\/gallery\/(?:hsr|ww|nte|aniimo)\/character\/[0-9a-f]{8}-[0-9a-f-]{27}(?:\/|$)/i.test(new URL(url).pathname));
  if (uuidEntityUrls.length > 0) {
    throw new Error(`UUID-based character sitemap URLs detected: ${uuidEntityUrls.join(', ')}`);
  }
}

// HSR 캐릭터 이미지 목록 빌드
function getHsrCharacterImages(charData) {
  if (!charData) return [];
  if (charData.fixedUrl) return [charData.fixedUrl];

  if (charData.isTrailblazer) {
    return [
      `${CDN_URL}/hsr%20images/%EC%BA%90%EB%A6%AD%ED%84%B0/%EA%B0%9C%EC%B2%99%EC%9E%90/art01.webp`,
      `${CDN_URL}/hsr%20images/%EC%BA%90%EB%A6%AD%ED%84%B0/%EA%B0%9C%EC%B2%99%EC%9E%90/art01-01.webp`
    ];
  }

  const folder = charData.folderName || charData.name || charData.id;
  return [`${CDN_URL}/hsr%20images/%EC%BA%90%EB%A6%AD%ED%84%B0/${encodeAssetPath(folder)}/art01.webp`];
}

// WW 캐릭터 이미지 목록 빌드
function getWwCharacterImages(charData) {
  if (!charData) return [];
  if (charData.fixedUrl) return [charData.fixedUrl];

  if (charData.isRover) {
    const folderName = charData.folderName || `방랑자 · ${charData.attribute}`;
    return [
      `${CDN_URL}/ww%20images/skills/${encodeAssetPath(folderName)}/${encodeAssetPath(folderName)}%28%EB%82%A8%29.webp`,
      `${CDN_URL}/ww%20images/skills/${encodeAssetPath(folderName)}/${encodeAssetPath(folderName)}%28%EC%95%AC%29.webp`
    ];
  }

  const folder = charData.folderName || charData.name || charData.id;
  return [`${CDN_URL}/ww%20images/skills/${encodeAssetPath(folder)}/${encodeAssetPath(folder)}.webp`];
}

// XML URL 노드 생성기
function buildUrlNode(locUrl, lastmod, priority, changefreq = 'daily', imageUrls = []) {
  // XML 특수문자 (&) 이스케이프
  const escapedLocUrl = locUrl.replace(/&/g, '&amp;');

  let node = `  <url>\n`;
  node += `    <loc>${escapedLocUrl}</loc>\n`;
  if (lastmod) {
    node += `    <lastmod>${lastmod}</lastmod>\n`;
  }
  node += `    <changefreq>${changefreq}</changefreq>\n`;
  node += `    <priority>${priority}</priority>\n`;

  imageUrls.forEach(img => {
    const escapedImg = img.replace(/&/g, '&amp;');
    node += `    <image:image>\n`;
    node += `      <image:loc>${escapedImg}</image:loc>\n`;
    node += `    </image:image>\n`;
  });

  node += `  </url>\n`;
  return node;
}

async function generateSitemap() {
  try {
    const wwIds = getCharacterIds(WW_CHAR_DIR);
    const hsrIds = getCharacterIds(HSR_CHAR_DIR);
    const registeredHsrGuides = getRegisteredHsrGuides();
    const registeredWwGuides = getRegisteredWwGuides();
    const wwWeapons = getWwWeapons();
    const hsrLightConeNames = getHsrLightConeNames();
    const hsrRelicNames = getTopLevelStringValues(HSR_RELICS_FILE, 'name');
    const hsrOrnamentNames = getTopLevelStringValues(HSR_ORNAMENTS_FILE, 'name');

    console.log(`Found ${wwIds.length} Wuthering Waves characters.`);
    console.log(`Found ${registeredWwGuides.size} Wuthering Waves guides.`);
    console.log(`Found ${hsrIds.length} Honkai Star Rail characters.`);
    console.log(`Found ${registeredHsrGuides.size} HSR guides in index.`);
    console.log(`Found ${wwWeapons.length} Wuthering Waves weapons.`);
    console.log(`Found ${hsrLightConeNames.length} HSR light cones.`);
    console.log(`Found ${hsrRelicNames.length} HSR relic sets.`);
    console.log(`Found ${hsrOrnamentNames.length} HSR ornament sets.`);

    const allUrls = [];
    const allUrlSet = new Set();

    const mainEntries = [];
    const hsrEntries = [];
    const wwEntries = [];
    const nteEntries = [];
    const aniimoEntries = [];
    const azurEntries = [];
    const blogEntries = [];

    const defaultBanner = `${BASE_URL}/assets/brand/rira-fox.webp`;

    // 도감 항목 주소: 영어 이름이 있으면 영어, 없으면 한글 이름의 로마자(2026-12-02 사용자 결정).
    const entitySlugs = createSlugRegistry();
    const legacyEntityRedirects = {};
    const englishNames = loadEntityEnglishNames();
    const hasHangul = (value) => /[ㄱ-힝]/.test(String(value));
    // 공략·서식지처럼 이미 주소 조각이 있는 경우: 한글이 들어 있을 때만 로마자로 바꾼다.
    const slugPathFor = (game, type, slug) => hasHangul(slug) ? entityPath(game, type, slug) : `/gallery/${game}/${type}/${encodeURIComponent(slug)}`;
    const entityPath = (game, type, name, slugKind = `${game}/${type}`) => {
      const ko = String(name).normalize('NFC');
      const slug = entitySlugs.slugFor(slugKind, ko, englishNames[slugKind]?.[ko]);
      const next = `/gallery/${game}/${type}/${slug}`;
      legacyEntityRedirects[`/gallery/${game}/${type}/${ko}`] = next;
      return next;
    };

    function addEntry(targetArray, url, lastmod, priority, changefreq, images = []) {
      if (allUrlSet.has(url)) return;
      allUrlSet.add(url);
      allUrls.push(url);
      const xmlNode = buildUrlNode(url, lastmod, priority, changefreq, images);
      targetArray.push({ url, lastmod, xmlNode });
    }

    // Equipment that no character guide recommends only repeats official data:
    // keep it reachable at the edge, but leave it out of the sitemap.
    const equipment = loadEquipmentRecommendations();
    const appOnlyPaths = new Set();
    function addEquipmentEntry(kind, name, targetArray, url, ...rest) {
      if (equipment.isIndexable(kind, name)) addEntry(targetArray, url, ...rest);
      else appOnlyPaths.add(decodeURI(new URL(url).pathname));
    }

    // 1. Core Static & Hub Pages -> sitemap-main.xml
    addEntry(mainEntries, `${BASE_URL}/`, null, '1.0', 'daily', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/about`, null, '0.8', 'monthly', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/privacy`, null, '0.5', 'monthly', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/tos`, null, '0.5', 'monthly', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/contact`, null, '0.5', 'monthly', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/gallery/hsr`, null, '0.9', 'daily', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/gallery/ww`, null, '0.9', 'daily', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/gallery/nte`, null, '0.9', 'daily', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/gallery/aniimo`, null, '0.9', 'daily', [defaultBanner]);
    addEntry(mainEntries, `${BASE_URL}/gallery/azur`, null, '0.9', 'daily', [defaultBanner]);

    // 2. Honkai: Star Rail -> sitemap-hsr.xml
    addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/tierlist`, null, '0.9', 'daily', [defaultBanner]);
    addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/parties`, null, '0.8', 'weekly', [defaultBanner]);
    addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/terminology`, null, '0.7', 'monthly', [defaultBanner]);
    for (const slug of Object.values(GALLERY_MENU_PATHS.hsr)) addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/${slug}`, null, '0.8', 'daily', [defaultBanner]);

    hsrIds.forEach(id => {
      const charData = parseHsrCharacter(id);
      const images = getHsrCharacterImages(charData);
      const charLastmod = charData?.filePath ? getFileLastmod(charData.filePath) : null;
      addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/character/${id}`, charLastmod, '0.8', 'daily', images);

      if (charData) {
        const guideFilename = findRegisteredHsrGuide(charData, registeredHsrGuides);
        if (guideFilename) {
          const guideFilePath = path.join(HSR_GUIDE_DIR, `${guideFilename}.ts`);
          const guideLastmod = getFileLastmod(guideFilePath) || charLastmod;
          addEntry(hsrEntries, `${BASE_URL}/gallery/hsr/character/${id}/guide`, guideLastmod, '0.8', 'daily', images);
        }
      }
    });

    hsrLightConeNames.forEach(name => {
      addEquipmentEntry('lightcone', name, hsrEntries, `${BASE_URL}${entityPath('hsr', 'lightcone', name)}`, null, '0.7', 'weekly');
    });

    const relicLastmod = getFileLastmod(HSR_RELICS_FILE);
    const ornamentLastmod = getFileLastmod(HSR_ORNAMENTS_FILE);

    hsrRelicNames.forEach(name => {
      addEquipmentEntry('relic', name, hsrEntries, `${BASE_URL}${entityPath('hsr', 'relic', name)}`, relicLastmod, '0.7', 'weekly');
    });

    hsrOrnamentNames.forEach(name => {
      addEquipmentEntry('ornament', name, hsrEntries, `${BASE_URL}${entityPath('hsr', 'ornament', name)}`, ornamentLastmod, '0.7', 'weekly');
    });

    // 3. Wuthering Waves -> sitemap-ww.xml
    addEntry(wwEntries, `${BASE_URL}/gallery/ww/tierlist`, null, '0.9', 'daily', [defaultBanner]);
    for (const slug of Object.values(GALLERY_MENU_PATHS.ww)) addEntry(wwEntries, `${BASE_URL}/gallery/ww/${slug}`, null, '0.8', 'daily', [defaultBanner]);
    addEntry(wwEntries, `${BASE_URL}/gallery/ww/parties`, null, '0.8', 'weekly', [defaultBanner]);

    const wwGuideFileLastmod = getFileLastmod(path.join(ROOT_DIR, 'ww-hub', 'data', 'guides.ts'));
    wwIds.forEach(id => {
      const charData = parseWwCharacter(id);
      const images = getWwCharacterImages(charData);
      const charLastmod = charData?.filePath ? getFileLastmod(charData.filePath) : null;
      addEntry(wwEntries, `${BASE_URL}/gallery/ww/character/${id}`, charLastmod, '0.8', 'daily', images);

      const charName = charData?.name || charData?.folderName || id;
      const hasWwGuide = registeredWwGuides.has(charName) ||
                         registeredWwGuides.has(charData?.folderName) ||
                         registeredWwGuides.has(id);
      if (hasWwGuide) {
        const guideLastmod = wwGuideFileLastmod || charLastmod;
        addEntry(wwEntries, `${BASE_URL}/gallery/ww/character/${id}/guide`, guideLastmod, '0.9', 'daily', images);
      }
    });

    const weaponsLastmod = getFileLastmod(WEAPONS_FILE);
    wwWeapons.forEach(wp => {
      const imageUrl = `${CDN_URL}/ww%20images/Weapons/${encodeAssetPath(wp.name)}.webp`;
      addEquipmentEntry('weapon', wp.name, wwEntries, `${BASE_URL}${entityPath('ww', 'weapon', wp.name)}`, weaponsLastmod, '0.8', 'daily', [imageUrl]);
    });

    // Notion WW and NTE items
    const notionData = getNotionData();
    console.log(`Processing ${notionData.length} Notion items for sitemap...`);
    notionData.forEach(item => {
      if (!item.name) return;
      const cleanType = item.type || '';
      const isWwWeapon = item.dbSource === 'weapons' && ['대검', '직검', '권총', '권갑', '증폭기', '무기'].includes(cleanType);
      const isNteCharacter = item.dbSource === 'nte_characters';
      const isNteArc = item.dbSource === 'nte_arcs';
      const isWwEcho = item.dbSource === 'ww_echoes';

      if (isNteCharacter) {
        const imageUrl = `${CDN_URL}/nte%20images/skills/${encodeAssetPath(item.name)}/${encodeAssetPath(item.name)}.webp`;
        addEntry(nteEntries, `${BASE_URL}${entityPath('nte', 'character', item.name)}`, null, '0.8', 'daily', [imageUrl]);
      } else if (isNteArc) {
        const imageUrl = `${CDN_URL}/nte%20images/arcs/${encodeAssetPath(item.name)}.webp`;
        addEquipmentEntry('arc', item.name, nteEntries, `${BASE_URL}${entityPath('nte', 'weapon', item.name)}`, null, '0.8', 'daily', [imageUrl]);
      } else if (isWwWeapon) {
        const imageUrl = `${CDN_URL}/ww%20images/Weapons/${encodeAssetPath(item.name)}.webp`;
        addEquipmentEntry('weapon', item.name, wwEntries, `${BASE_URL}${entityPath('ww', 'weapon', item.name)}`, null, '0.8', 'daily', [imageUrl]);
      } else if (isWwEcho) {
        addEquipmentEntry('echo', item.name, wwEntries, `${BASE_URL}${entityPath('ww', 'echo', item.name)}`, null, '0.7', 'weekly');
      }
    });

    // 4. Neverness to Everness (NTE) -> sitemap-nte.xml
    addEntry(nteEntries, `${BASE_URL}/gallery/nte/parties`, null, '0.8', 'weekly', [defaultBanner]);
    for (const slug of Object.values(GALLERY_MENU_PATHS.nte)) addEntry(nteEntries, `${BASE_URL}/gallery/nte/${slug}`, null, '0.8', 'daily', [defaultBanner]);

    // 5. Aniimo -> sitemap-aniimo.xml
    addEntry(aniimoEntries, `${BASE_URL}/gallery/aniimo/characters`, null, '0.8', 'weekly', [defaultBanner]);
    addEntry(aniimoEntries, `${BASE_URL}/gallery/aniimo/locations`, null, '0.8', 'weekly', [defaultBanner]);
    addEntry(aniimoEntries, `${BASE_URL}/gallery/aniimo/type-chart`, null, '0.8', 'weekly', [defaultBanner]);
    addEntry(aniimoEntries, `${BASE_URL}/gallery/aniimo/personality`, null, '0.8', 'weekly', [defaultBanner]);
    addEntry(aniimoEntries, `${BASE_URL}/gallery/aniimo/party-builder`, null, '0.8', 'weekly', [defaultBanner]);

    if (fs.existsSync(GUIDE_ARTICLES_FILE)) {
      const nteAnalyses = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'nte-hub/data/guideAnalysis.json'), 'utf8'));
      const publishedGuides = JSON.parse(fs.readFileSync(GUIDE_ARTICLES_FILE, 'utf8'))
        .map(article => attachNteGuideAnalysis(article, nteAnalyses))
        .filter(article => article.status === 'published');
      const guideTargets = { hsr: hsrEntries, ww: wwEntries, nte: nteEntries, aniimo: aniimoEntries };
      const gamesWithGuides = new Set(publishedGuides.map(article => article.gameId));
      gamesWithGuides.forEach(gameId => {
        const target = guideTargets[gameId];
        if (target) addEntry(target, `${BASE_URL}/gallery/${gameId}/guides`, null, '0.8', 'weekly', [defaultBanner]);
      });
      publishedGuides.forEach(article => {
        const target = guideTargets[article.gameId];
        if (target) addEntry(target, `${BASE_URL}${slugPathFor(article.gameId, 'guides', article.slug)}`, article.reviewedAt || article.publishedAt, '0.8', 'monthly', [defaultBanner]);
      });
    }

    const aniimoFileLastmod = getFileLastmod(ANIIMO_DATA_FILE);
    const aniimoItems = loadAniimoCatalog(ROOT_DIR);
    aniimoItems.forEach(item => {
      addEntry(aniimoEntries, `${BASE_URL}${entityPath('aniimo', 'character', item.name)}`, item.checkedAt || aniimoFileLastmod, '0.8', 'weekly', item.imageUrl ? [item.imageUrl] : []);
    });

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

    OFFICIAL_ANIIMO_HABITATS.forEach(habitat => {
      const slug = habitat.trim().replace(/\s+/g, '-');
      const lastmod = [aniimoFileLastmod, getLocationFieldNotes(habitat)?.reviewedAt].filter(Boolean).sort().at(-1) || null;
      addEntry(aniimoEntries, `${BASE_URL}${slugPathFor('aniimo', 'location', slug)}`, lastmod, '0.7', 'weekly');
    });
    getWaveLocations(aniimoItems).forEach(location => {
      const entries = aniimoItems.filter(item => item.forms.some(form => form.locations.includes(location.name)));
      const lastmod = entries.map(item => item.checkedAt).filter(Boolean).sort().at(-1) || aniimoFileLastmod;
      addEntry(aniimoEntries, `${BASE_URL}${slugPathFor('aniimo', 'location', decodeURIComponent(aniimoLocationPath(location.name, location.regionId).split('/').pop()))}`, lastmod, '0.7', 'weekly');
    });

    // 6. Blog & Notices -> sitemap-blog.xml
    addEntry(blogEntries, `${BASE_URL}/notices`, null, '0.8', 'weekly', [defaultBanner]);
    loadAllNotices(ROOT_DIR).forEach(notice => {
      if (!notice?.id) return;
      addEntry(
        blogEntries,
        `${BASE_URL}/notices/${encodeURIComponent(notice.id)}`,
        notice.updatedAt || notice.createdAt || null,
        '0.7',
        'monthly',
        [defaultBanner]
      );
    });

    const blogFilePath = path.join(ROOT_DIR, 'common-hub', 'data', 'blogData.ts');
    if (fs.existsSync(blogFilePath)) {
      const blogContent = fs.readFileSync(blogFilePath, 'utf8');
      const blogMatches = [...blogContent.matchAll(/id:\s*["'](.*?)["'][\s\S]*?date:\s*["'](\d{4}-\d{2}-\d{2})["']/g)];
      blogMatches.forEach(m => {
        const blogId = m[1];
        const publishedDate = m[2];
        addEntry(blogEntries, `${BASE_URL}/blog/${encodeURIComponent(blogId)}`, publishedDate, '0.8', 'weekly');
      });
    }

    // Validation
    validateGeneratedUrls(allUrls, new Set(wwIds));

    // File writing helper
    // No build-date fallback: a sitemap whose pages carry no date gets no lastmod.
    function getMaxLastmod(entries) {
      let max = null;
      for (const e of entries) {
        if (e.lastmod && (!max || e.lastmod > max)) {
          max = e.lastmod;
        }
      }
      return max;
    }

    function writeSubSitemap(filename, entries) {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.map(e => e.xmlNode).join('')}</urlset>
`;
      const filePath = path.join(PUBLIC_DIR, filename);
      fs.writeFileSync(filePath, xml, 'utf8');
      console.log(`Successfully generated ${filename} with ${entries.length} URLs.`);
    }

    // Write 6 sub-sitemaps
    writeSubSitemap('sitemap-main.xml', mainEntries);
    writeSubSitemap('sitemap-hsr.xml', hsrEntries);
    writeSubSitemap('sitemap-ww.xml', wwEntries);
    writeSubSitemap('sitemap-nte.xml', nteEntries);
    // 6. Azur Promilia -> sitemap-azur.xml (정리된 캐릭터와 설명이 있는 키보만, 나머지는 열 수 있되 noindex)
    const azurCharacterLastmod = getFileLastmod(AZUR_CHARACTER_FILE);
    const azurKiboLastmod = getFileLastmod(AZUR_KIBO_FILE);
    for (const sub of ['characters', 'kibo', 'elements', 'genes']) addEntry(azurEntries, `${BASE_URL}/gallery/azur/${sub}`, sub === 'kibo' || sub === 'genes' ? azurKiboLastmod : azurCharacterLastmod, '0.8', 'weekly', [defaultBanner]);
    const azurCharacters = JSON.parse(fs.readFileSync(AZUR_CHARACTER_FILE, 'utf8')).sort((a, b) => a.releaseOrder - b.releaseOrder);
    for (const character of azurCharacters) {
      const url = `${BASE_URL}${entityPath('azur', 'character', character.name)}`;
      if (isAzurCharacterIndexable(character)) addEntry(azurEntries, url, azurCharacterLastmod, '0.8', 'weekly');
      else appOnlyPaths.add(entityPath('azur', 'character', character.name));
    }
    const azurKibo = JSON.parse(fs.readFileSync(AZUR_KIBO_FILE, 'utf8'));
    for (const kibo of azurKibo) {
      if (isAzurKiboIndexable(kibo)) addEntry(azurEntries, `${BASE_URL}/gallery/azur/kibo/${kibo.slug}`, azurKiboLastmod, '0.6', 'weekly');
      else appOnlyPaths.add('/gallery/azur/kibo/' + kibo.slug);
    }

    writeSubSitemap('sitemap-aniimo.xml', aniimoEntries);
    writeSubSitemap('sitemap-azur.xml', azurEntries);
    writeSubSitemap('sitemap-blog.xml', blogEntries);

    // Build & Write master sitemap index (sitemap.xml)
    const subSitemaps = [
      { name: 'sitemap-main.xml', entries: mainEntries },
      { name: 'sitemap-hsr.xml', entries: hsrEntries },
      { name: 'sitemap-ww.xml', entries: wwEntries },
      { name: 'sitemap-nte.xml', entries: nteEntries },
      { name: 'sitemap-aniimo.xml', entries: aniimoEntries },
      { name: 'sitemap-azur.xml', entries: azurEntries },
      { name: 'sitemap-blog.xml', entries: blogEntries },
    ];

    let indexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;
    subSitemaps.forEach(s => {
      const lastmod = getMaxLastmod(s.entries);
      indexXml += `  <sitemap>
    <loc>${BASE_URL}/${s.name}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}  </sitemap>
`;
    });
    indexXml += `</sitemapindex>\n`;

    const masterSitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
    fs.writeFileSync(masterSitemapPath, indexXml, 'utf8');
    console.log(`Successfully generated sitemap index at ${masterSitemapPath} (${allUrls.length} total indexed URLs across ${subSitemaps.length} sub-sitemaps).`);

    const nteItemImagePaths = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'nte-hub', 'data', 'itemImages.json'), 'utf8'));
    const registeredNteItemNames = new Set(notionData.filter(item => item.dbSource === 'nte_items').map(item => item.name));
    for (const name of Object.keys(nteItemImagePaths)) {
      if (registeredNteItemNames.has(name)) appOnlyPaths.add(entityPath('nte', 'item', name));
    }

    // GF2 허브는 비공개 준비 단계라 사이트맵에 넣지 않고, 열 수 있는 경로로만 등록한다(페이지는 noindex).
    const gf2Summary = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'gf2-hub', 'data', 'generated', 'summary.json'), 'utf8'));
    appOnlyPaths.add('/gallery/gf2');
    appOnlyPaths.add('/gallery/gf2/dolls');
    for (const doll of gf2Summary) appOnlyPaths.add(entityPath('gf2', 'character', doll.name));

    const edgeRoutes = [...new Set([
      ...allUrls.map(entry => decodeURI(new URL(entry).pathname)),
      ...appOnlyPaths,
      '/admin',
      '/search',
      '/gallery/nte/tierlist',
    ])].sort((a, b) => a.localeCompare(b, 'ko'));
    const manifestSource = `// Generated by scripts/generate-sitemap.js. Do not edit manually.\n` +
      `export const INDEXABLE_AND_APP_PATHS = new Set(${JSON.stringify(edgeRoutes, null, 2)});\n` +
      `// 옛 한글 항목 주소 → 새 영어·로마자 주소(301). 키는 디코드한 경로다.\n` +
      `export const LEGACY_ENTITY_REDIRECTS: Record<string, string> = ${JSON.stringify(Object.fromEntries(Object.entries(legacyEntityRedirects).filter(([from, to]) => from !== to).sort(([a], [b]) => a.localeCompare(b, 'ko'))), null, 2)};\n`;
    fs.writeFileSync(EDGE_ROUTE_MANIFEST_FILE, manifestSource, 'utf8');
    // 앱이 링크를 만들고 주소를 읽을 때 쓰는 표(한글 이름 → 주소 조각).
    fs.writeFileSync(path.join(ROOT_DIR, 'common-hub', 'data', 'generated', 'entity-slugs.json'), JSON.stringify(entitySlugs.toJSON(), null, 1) + '\n', 'utf8');
    // 라우터(첫 화면 묶음)가 쓰는 공략 표만 따로 둔다.
    const guideSlugTable = Object.fromEntries(Object.entries(entitySlugs.toJSON()).filter(([kind]) => kind.endsWith('/guides')));
    fs.writeFileSync(path.join(ROOT_DIR, 'common-hub', 'data', 'generated', 'guide-slugs.json'), JSON.stringify(guideSlugTable, null, 1) + '\n', 'utf8');
    console.log(`Generated Cloudflare route manifest with ${edgeRoutes.length} valid application paths (${appOnlyPaths.size} unrecommended equipment pages kept out of the sitemap).`);

    // Submit only new or changed URLs, from the production Pages build only.
    await submitChangedUrlsToIndexNow({ baseUrl: BASE_URL, sitemaps: subSitemaps });

  } catch (error) {
    console.error('Fatal error during sitemap generation:', error);
    process.exitCode = 1;
  }
}

generateSitemap();
