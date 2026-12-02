import { normalizeHabitat, OFFICIAL_ANIIMO_HABITATS, OFFICIAL_HABITAT_TARGETS } from '../data/habitats';
import type { AniimoEntry } from '../types';
import { entityPath } from '../../common-hub/utils/entitySlug';

/**
 * Wave Archipelago places use their own namespace. A first-region entry can also be found in a Wave
 * Archipelago place (the official dex lists e.g. 클라우드폴 폭포 for 래빗배트); any name that is not one of
 * the 14 original habitats belongs to Wave Archipelago.
 */
export const getAniimoLocationRegion = (location: string, regionId?: string) =>
  regionId === '300301' || !(OFFICIAL_ANIIMO_HABITATS as readonly string[]).includes(normalizeHabitat(location.trim())) ? '300301' : undefined;

export const toAniimoLocationSlug = (location: string, regionId?: string) =>
  getAniimoLocationRegion(location, regionId) === '300301'
    ? `wave-archipelago--${location.trim().replace(/\s+/g, '-')}`
    : normalizeHabitat(location.trim()).replace(/\s+/g, '-');

// 주소는 한글 대신 로마자(예: 붓꽃 바다 → butkkot-bada, 2026-12-02). 표에 없는 곳은 예전 조각을 쓴다.
export const getAniimoLocationPath = (location: string, regionId?: string) =>
  entityPath('aniimo', 'location', toAniimoLocationSlug(location, regionId));

export const getAniimoLocationGroups = (entries: AniimoEntry[]) => [
  ...OFFICIAL_ANIIMO_HABITATS.map(name => ({ name, regionId: undefined as string | undefined, regionName: '', count: OFFICIAL_HABITAT_TARGETS[name] })),
  ...[...new Set(entries.filter(entry => entry.regionId === '300301').flatMap(entry => entry.forms.flatMap(form => form.locations || [])))].filter(name => name !== '미확인 구역').map(name => ({
    name, regionId: '300301', regionName: '웨이브 군도',
    count: entries.filter(entry => entry.forms.some(form => form.locations.includes(name))).length
  }))
];

export { normalizeHabitat };
