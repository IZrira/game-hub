/** Notion "아주르 캐릭터 DB" 한 명 (azur-hub/data/characters.json). 비어 있는 칸은 아직 정리 전이다. */
export interface AzurCharacter {
  name: string;
  releaseOrder: number;
  rarity: string;
  elements: string[];
  job: string;
  positions: string;
  race: string;
  affiliation: string;
  birthday: string;
  releaseVersion: string;
  names: string;
  voice: string;
  description: string;
  basicAttack: string;
  skill: string;
  ultimate: string;
  switchSkill: string;
  passive: string;
  terms: string;
  /** 게임 프로필의 「키보 친구」 */
  kiboPartner: string;
}

/** 키보 한 종 (azur-hub/data/kibo.json). 번호는 현재 게임 도감 번호("001", 특이체 "011A"), id는 게임 내부 ID로 이미지 파일 이름이다. */
export interface AzurKibo {
  id: string;
  no: string;
  /** 주소에 쓰는 번호: "1", "11a" */
  slug: string;
  name: string;
  /** 특이체 */
  special: boolean;
  elements: string[];
  /** 전투 역할: 화력·격파·보조·회복 */
  role: string;
  /** 계열, 예: ["이형 계열", "야수형"] */
  race: string[];
  size: string;
  /** 대전 성향, 예: ["원거리", "성장"] */
  duel: string[];
  description: string;
  starName: string;
  /** 도감 조사 보상 재료 */
  rewards: string[];
  /** 획득 안내 문구 */
  hint: string;
  /** 탈것 이동 방식: 지상·글라이더·비행·수영 */
  mount: string[];
  /** 하우징 작업 */
  works: string[];
  regions: string[];
  habitats: number;
  nightOnly: boolean;
  bossOnly: boolean;
  hasBoss: boolean;
  evolution: { group: string; chain: Array<{ id: string; level: number | null }> } | null;
  /** 언어별 표기(있는 키보만) */
  names: string;
  /** 일러스트·카드 그림이 있는지 */
  art: boolean;
  card: boolean;
}

export interface AzurKiboSkill {
  kind: string;
  name: string;
  icon: string;
  color: string;
  /** {0}, {1} 자리에 레벨별 수치가 들어간다. */
  text: string;
  /** 레벨 1~5 수치. 없으면 문장에 수치가 이미 들어 있다. */
  levels?: string[][];
}

/** 인자 한 종 (azur-hub/data/kibo-genes.json). 등급이 있는 인자는 문장에 ⟦일반 / 우수 / 희귀⟧ 값이 들어 있다. */
export interface AzurKiboGene {
  id: string;
  name: string;
  /** 선천·일반·반짝·디버프 */
  kind: '선천' | '일반' | '반짝' | '디버프';
  family: string;
  /** 계열 아이콘 번호(1~5) */
  familyIcon: number;
  /** 일반·우수·희귀 등급이 나뉘는 인자 */
  graded: boolean;
  text: string;
  element?: string;
  /** 이 인자를 주는 열매 */
  fruit?: string;
  /** 선천 인자로 가진 키보 id */
  innateKibo?: string[];
  /** 추천 인자로 가진 키보 id */
  recommendedKibo?: string[];
}

export interface AzurKiboPlace { region: string; near: string; count: number; day?: boolean; night?: boolean }

/** 키보 상세 (azur-hub/data/kibo-details.json, 상세 화면에서만 불러온다). */
export interface AzurKiboDetail {
  fieldSkills: AzurKiboSkill[];
  duelSkills: AzurKiboSkill[];
  genes: { innate: string[]; recommended: string[]; shiny: string[] };
  work: Array<{ work: string; baseScore: string }>;
  talentNote: string;
  talents: Array<{ work: string; name: string; text: string; levels: string[] }>;
  places: AzurKiboPlace[];
  bossPlaces: AzurKiboPlace[];
  mates: string[];
}

export interface AzurKiboDetails {
  kibo: Record<string, AzurKiboDetail>;
}
