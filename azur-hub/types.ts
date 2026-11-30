/** Notion "아주르 캐릭터 DB" 한 명 (azur-hub/data/characters.json). 비어 있는 칸은 아직 정리 전이다. */
export interface AzurCharacter {
  name: string;
  releaseOrder: number;
  rarity: string;
  elements: string[];
  job: string;
  positions: string;
  weapon: string;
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

/** 키보 (azur-hub/data/kibo.json, 원본은 Notion 「키보 DB」). 번호는 도감 번호, 이미지는 기본·이색·특수 그림. 빈 칸은 자료 미공개. */
export interface AzurKibo {
  no: number;
  name: string;
  variants: Array<{ label: string; file: string }>;
  names: string;
  description: string;
  classification: string;
  elements: string[];
  type: string;
  farm: string[];
  mount: string[];
  stage: string;
  height: number | null;
  size: string;
  /** "이름(단계) → 이름(단계)" */
  growth: string;
}
