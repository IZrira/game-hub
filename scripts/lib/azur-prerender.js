// 아주르 프로밀리아 페이지의 검색용 초기 HTML. 앱 화면(azur-hub/pages)과 같은 데이터·제목·설명을 쓴다.
import fs from 'fs';
import path from 'path';
import {
  AZUR_TITLES, AZUR_ELEMENTS_DESCRIPTION, azurGenesDescription, azurCharacterDescription, azurCharacterTitle, azurCharactersDescription,
  azurHubDescription, azurKiboDescription, azurKiboListDescription, azurKiboTitle, isAzurCharacterIndexable, isAzurKiboIndexable,
} from '../../common-hub/utils/pageSeo.js';
import { ELEMENT_MATCHUPS, JOB_DESCRIPTIONS } from '../../azur-hub/data/azurGuideData.js';

const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const lines = value => String(value || '').split('\n').map(line => line.trim()).filter(Boolean);
const blocks = value => String(value || '').split(/\n\s*\n/).map(lines).filter(block => block.length);
const characterPath = name => `/gallery/azur/character/${encodeURIComponent(name)}`;
const kiboPath = no => `/gallery/azur/kibo/${no}`;
const kiboNo = no => `No.${no}`;
const HUB_NAV = '<nav aria-label="아주르 프로밀리아 메뉴"><ul><li><a href="/gallery/azur">아주르 프로밀리아 허브</a></li><li><a href="/gallery/azur/characters">캐릭터 도감</a></li><li><a href="/gallery/azur/kibo">키보 도감</a></li><li><a href="/gallery/azur/elements">원소 상성</a></li><li><a href="/gallery/azur/genes">인자 도감</a></li></ul></nav>';
const SKILLS = [['basicAttack', '기본 공격'], ['skill', '성명기'], ['ultimate', '성결기'], ['switchSkill', '성휴기'], ['passive', '성사']];
const ELEMENTS = ['불', '얼음', '나무', '바람', '땅', '번개', '물', '빛', '어둠', '무'];

export function loadAzurData(rootDir) {
  const read = file => JSON.parse(fs.readFileSync(path.join(rootDir, 'azur-hub', 'data', file), 'utf8'));
  return {
    characters: read('characters.json').sort((a, b) => a.releaseOrder - b.releaseOrder),
    kibo: read('kibo.json'),
    kiboDetails: read('kibo-details.json'),
    genes: read('kibo-genes.json'),
  };
}

const characterHtml = (character, characters) => {
  const profile = [['등급', character.rarity], ['전략 직업', character.job], ['원소', character.elements.join('·')], ['종족', character.race], ['소속', character.affiliation], ['생일', character.birthday], ['키보 친구', character.kiboPartner], ['출시 버전', character.releaseVersion]].filter(([, value]) => value);
  const skills = SKILLS.map(([key, label]) => {
    const parts = blocks(character[key]);
    if (!parts.length) return '';
    return `<section><h3>${label} · ${escapeHtml(parts[0][0])}</h3>${parts.map((block, index) => `${index ? `<h4>${escapeHtml(block[0])}</h4>` : ''}${block.slice(1).map(line => `<p>${escapeHtml(line)}</p>`).join('')}`).join('')}</section>`;
  }).join('');
  const positions = lines(character.positions).map(line => `<li>${escapeHtml(line)}</li>`).join('');
  const terms = lines(character.terms).map(line => `<li>${escapeHtml(line)}</li>`).join('');
  const others = characters.filter(other => other.name !== character.name && isAzurCharacterIndexable(other)).map(other => `<li><a href="${characterPath(other.name)}">${escapeHtml(`${other.name} · ${other.job} · ${other.elements.join('·')}`)}</a></li>`).join('');
  return `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a> &gt; <a href="/gallery/azur/characters">캐릭터 도감</a></p><h1>${escapeHtml(character.name)}</h1>`
    + `<p>${escapeHtml(azurCharacterDescription(character))}</p>${lines(character.description).map(line => `<p>${escapeHtml(line)}</p>`).join('')}`
    + `<h2>프로필</h2><dl>${profile.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>`
    + (JOB_DESCRIPTIONS[character.job] ? `<p>${escapeHtml(character.job)}: ${escapeHtml(JOB_DESCRIPTIONS[character.job])}</p>` : '')
    + `<h2>스킬</h2>${skills}`
    + (positions ? `<h2>전투 포지션</h2><ul>${positions}</ul>` : '')
    + (terms ? `<h2>용어</h2><ul>${terms}</ul>` : '')
    + `<h2>다른 캐릭터</h2><ul>${others}</ul>${HUB_NAV}</article>`;
};

const geneLine = gene => `${gene.name}(${gene.kind}): ${gene.text.replace(/⟦([^⟧]*)⟧/g, '$1')}`;

const kiboHtml = (kibo, allKibo, details, geneMap) => {
  const habitat = kibo.bossOnly ? '우두머리로만 나옴' : kibo.habitats ? `${kibo.regions.join(', ')} · ${kibo.habitats}곳` : '지도에 서식지 없음';
  const facts = [['원소', kibo.elements.join('·')], ['전투 역할', kibo.role], ['계열', kibo.race.join(' · ')], ['크기', kibo.size], ['대전 성향', kibo.duel.join(' · ')], ['탈것', kibo.mount.join(' · ') || '불가'], ['하우징', kibo.works.join(', ') || '없음'], ['서식지', habitat], ['별빛 이름', kibo.starName], ['조사 보상', kibo.rewards.join(' · ')], ['획득', kibo.hint]].filter(([, value]) => value);
  const byId = new Map(allKibo.map(item => [item.id, item]));
  const growth = (kibo.evolution?.chain || []).map(step => {
    const target = byId.get(step.id);
    const label = `${target ? target.name : step.id}${step.level != null ? ` (Lv.${step.level}에 진화)` : ''}`;
    return `<li>${target && target.id !== kibo.id && isAzurKiboIndexable(target) ? `<a href="${kiboPath(target.slug)}">${escapeHtml(label)}</a>` : escapeHtml(label)}</li>`;
  }).join('');
  const detail = details?.kibo?.[kibo.id];
  const fill = (skill, level) => skill.text.replace(/\{(\d+)\}/g, (match, index) => skill.levels?.[level]?.[Number(index)] ?? match);
  const skills = list => list.map(skill => `<li><h3>${escapeHtml(`${skill.kind} · ${skill.name}`)}</h3><p>${escapeHtml(fill(skill, 0))}</p></li>`).join('');
  const genes = detail ? [...detail.genes.innate, ...detail.genes.recommended, ...detail.genes.shiny].map(id => geneMap.get(id)).filter(Boolean)
    .map(gene => `<li>${escapeHtml(geneLine(gene))}</li>`).join('') : '';
  const talents = detail ? detail.talents.map(talent => `<li>${escapeHtml(`${talent.name}: ${talent.text}`)}</li>`).join('') : '';
  const others = allKibo.filter(other => other.id !== kibo.id && isAzurKiboIndexable(other)).map(other => `<li><a href="${kiboPath(other.slug)}">${escapeHtml(`${kiboNo(other.no)} ${other.name}`)}</a></li>`).join('');
  return `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a> &gt; <a href="/gallery/azur/kibo">키보 도감</a></p><h1>${escapeHtml(kibo.name)}</h1><p>${kiboNo(kibo.no)}</p>`
    + `<p>${escapeHtml(kibo.description)}</p><dl>${facts.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>`
    + (growth ? `<h2>진화</h2><ol>${growth}</ol>` : '')
    + (detail?.fieldSkills.length ? `<h2>필드 전투 스킬 (레벨 1)</h2><ul>${skills(detail.fieldSkills)}</ul>` : '')
    + (detail?.duelSkills.length ? `<h2>키보 대전 스킬</h2><ul>${skills(detail.duelSkills)}</ul>` : '')
    + (genes ? `<h2>인자</h2><ul>${genes}</ul>` : '')
    + (talents ? `<h2>하우징 재능</h2><ul>${talents}</ul>` : '')
    + (kibo.names ? `<h2>언어별 표기</h2>${lines(kibo.names).map(line => `<p>${escapeHtml(line)}</p>`).join('')}` : '')
    + `<h2>다른 키보</h2><ul>${others}</ul>${HUB_NAV}</article>`;
};

/** 아주르 경로면 { title, description, content }, 아니면 null. */
export function getAzurPrerender(routePath, rootDir) {
  if (!routePath.startsWith('/gallery/azur')) return null;
  const { characters, kibo, kiboDetails, genes } = loadAzurData(rootDir);
  const geneMap = new Map(genes.map(gene => [gene.id, gene]));
  const filled = characters.filter(isAzurCharacterIndexable);
  const characterList = list => `<ul>${list.map(character => `<li><a href="${characterPath(character.name)}">${escapeHtml(`${character.name} · ${character.rarity} ${character.job} · ${character.elements.join('·')}`)}</a></li>`).join('')}</ul>`;
  const jobList = `<ul>${Object.entries(JOB_DESCRIPTIONS).map(([job, text]) => `<li><strong>${job}</strong> — ${escapeHtml(text)}</li>`).join('')}</ul>`;

  if (routePath === '/gallery/azur') {
    const description = azurHubDescription({ characters: characters.length, kibo: kibo.length });
    return {
      title: AZUR_TITLES.hub, description,
      content: `<article><h1>아주르 프로밀리아 허브</h1><p>${escapeHtml(description)}</p><dl><dt>캐릭터</dt><dd>${characters.length}명(스킬 정리 ${filled.length}명)</dd><dt>키보</dt><dd>${kibo.length}종</dd><dt>원소</dt><dd>${ELEMENTS.length}종</dd></dl>${HUB_NAV}<h2>정리된 캐릭터</h2>${characterList(filled)}<h2>전략 직업</h2>${jobList}</article>`,
    };
  }
  if (routePath === '/gallery/azur/characters') {
    const description = azurCharactersDescription(characters.length);
    return {
      title: AZUR_TITLES.characters, description,
      content: `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a></p><h1>아주르 프로밀리아 캐릭터 도감</h1><p>${escapeHtml(description)}</p><h2>스킬을 정리한 캐릭터</h2>${characterList(filled)}<h2>전략 직업</h2>${jobList}${HUB_NAV}</article>`,
    };
  }
  if (routePath === '/gallery/azur/kibo') {
    const description = azurKiboListDescription(kibo.length);
    return {
      title: AZUR_TITLES.kibo, description,
      content: `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a></p><h1>아주르 프로밀리아 키보 도감</h1><p>${escapeHtml(description)}</p><ul>${kibo.map(item => `<li>${isAzurKiboIndexable(item) ? `<a href="${kiboPath(item.slug)}">${escapeHtml(`${kiboNo(item.no)} ${item.name}`)}</a>` : escapeHtml(`${kiboNo(item.no)} ${item.name}`)}${item.elements.length ? ` · ${escapeHtml(item.elements.join('·'))}` : ''}${item.role ? ` · ${escapeHtml(item.role)}` : ''}</li>`).join('')}</ul>${HUB_NAV}</article>`,
    };
  }
  if (routePath === '/gallery/azur/elements') {
    const rows = ELEMENTS.filter(element => element !== '무').map(element => {
      const { strong, weak } = ELEMENT_MATCHUPS[element];
      return `<li><strong>${element}</strong> — 유리: ${strong.join('·') || '없음'} / 불리: ${weak.join('·') || '없음'}</li>`;
    }).join('');
    return {
      title: AZUR_TITLES.elements, description: AZUR_ELEMENTS_DESCRIPTION,
      content: `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a></p><h1>원소 상성</h1><p>${escapeHtml(AZUR_ELEMENTS_DESCRIPTION)}</p><h2>공격하는 원소 기준</h2><ul>${rows}</ul><p>무 원소는 상성 관계가 없습니다.</p>${HUB_NAV}</article>`,
    };
  }
  if (routePath === '/gallery/azur/genes') {
    const description = azurGenesDescription(genes.length);
    const byId = new Map(kibo.map(item => [item.id, item]));
    const groups = ['선천', '일반', '반짝', '디버프'].map(kind => {
      const items = genes.filter(gene => gene.kind === kind).map(gene => {
        const holders = [...(gene.innateKibo || []), ...(gene.recommendedKibo || [])].map(id => byId.get(id)).filter(item => item && isAzurKiboIndexable(item));
        const links = holders.length ? ` (${holders.slice(0, 5).map(item => `<a href="${kiboPath(item.slug)}">${escapeHtml(item.name)}</a>`).join(', ')}${holders.length > 5 ? ` 외 ${holders.length - 5}마리` : ''})` : '';
        return `<li>${escapeHtml(`${geneLine(gene)} · ${gene.family}`)}${links}</li>`;
      }).join('');
      return `<h2>${kind} 인자</h2><ul>${items}</ul>`;
    }).join('');
    return {
      title: AZUR_TITLES.genes, description,
      content: `<article><p><a href="/gallery/azur">아주르 프로밀리아 허브</a></p><h1>아주르 프로밀리아 인자 도감</h1><p>${escapeHtml(description)}</p>${groups}${HUB_NAV}</article>`,
    };
  }
  const characterMatch = routePath.match(/^\/gallery\/azur\/character\/([^/]+)$/);
  if (characterMatch) {
    const name = decodeURIComponent(characterMatch[1]).normalize('NFC');
    const character = characters.find(candidate => candidate.name.normalize('NFC') === name);
    if (!character) return null;
    return { title: azurCharacterTitle(character.name), description: azurCharacterDescription(character), content: characterHtml(character, characters) };
  }
  const kiboMatch = routePath.match(/^\/gallery\/azur\/kibo\/(\d+[a-z]?)$/);
  if (kiboMatch) {
    const item = kibo.find(candidate => candidate.slug === kiboMatch[1]);
    if (!item) return null;
    return { title: azurKiboTitle(item.name), description: azurKiboDescription(item), content: kiboHtml(item, kibo, kiboDetails, geneMap) };
  }
  return null;
}
