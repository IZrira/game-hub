/** 공용 캐릭터 상세 화면의 칸 순서·번호·옛 앵커 규칙. */

export type DetailSlotId =
  | 'profile'
  | 'stats'
  | 'growth'
  | 'skills'
  | 'gear'
  | 'party'
  | 'gallery'
  | 'terms';

export const DETAIL_SLOT_ORDER: readonly DetailSlotId[] = [
  'profile',
  'stats',
  'growth',
  'skills',
  'gear',
  'party',
  'gallery',
  'terms',
];

export const DETAIL_SLOT_TITLES: Record<DetailSlotId, string> = {
  profile: '프로필',
  stats: '능력치',
  growth: '육성',
  skills: '스킬',
  gear: '장비',
  party: '파티',
  gallery: '일러스트',
  terms: '용어',
};

export interface NumberedSlot {
  id: DetailSlotId;
  num: number;
  title: string;
}

/** 보이는 칸만 고정 순서대로 1부터 번호를 매긴다. */
export function numberSlots(present: Partial<Record<DetailSlotId, boolean>>): NumberedSlot[] {
  return DETAIL_SLOT_ORDER.filter((id) => present[id]).map((id, index) => ({
    id,
    num: index + 1,
    title: DETAIL_SLOT_TITLES[id],
  }));
}

/** 통일 전 허브별 섹션 id → 새 칸 id. 외부에서 들어오는 옛 #앵커를 살리기 위해 둔다. */
export const LEGACY_DETAIL_ANCHORS: Record<string, DetailSlotId> = {
  overview: 'profile',
  positions: 'profile',
  materials: 'growth',
  'resonance-chain': 'skills',
  'console-layout': 'skills',
  mind: 'skills',
  helix: 'skills',
  oath: 'skills',
  equipment: 'gear',
  bond: 'gear',
  synergy: 'party',
  skins: 'gallery',
};

const SLOT_IDS = new Set<string>(DETAIL_SLOT_ORDER);

export function resolveDetailAnchor(hash: string): DetailSlotId | null {
  let key = hash.startsWith('#') ? hash.slice(1) : hash;
  try {
    key = decodeURIComponent(key);
  } catch {
    // 잘못된 인코딩은 원문 그대로 비교한다.
  }
  if (SLOT_IDS.has(key)) return key as DetailSlotId;
  return Object.prototype.hasOwnProperty.call(LEGACY_DETAIL_ANCHORS, key) ? LEGACY_DETAIL_ANCHORS[key] : null;
}
