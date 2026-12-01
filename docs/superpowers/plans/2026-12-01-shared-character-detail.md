# 공용 캐릭터 상세 화면 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HSR·WW·NTE·GF2·아주르 캐릭터 상세 페이지가 같은 칸 순서·번호·고정 바로 가기·히어로 배치를 쓰게 한다.

**Architecture:** `common-hub/components/characterDetail/`에 칸 규칙(순서·번호·옛 앵커)과 뼈대 컴포넌트를 둔다. 각 허브 페이지는 칸별 내용(React 노드)과 칸이 있는지만 넘기고, 칸 안 화면은 기존 컴포넌트를 그대로 쓴다. 허브 하나씩 바꿔 검증·배포한다.

**Tech Stack:** React 19 + React Router + Tailwind, Vitest + Testing Library, TypeScript(`tsc --noEmit`).

**Spec:** `docs/superpowers/specs/2026-12-01-shared-character-detail-design.md`

## Global Constraints

- 칸 순서: profile(프로필) → stats(능력치) → growth(육성) → skills(스킬) → gear(장비) → party(파티) → gallery(일러스트) → terms(용어).
- 번호: 보이는 칸만 1부터 차례로. 바로 가기 번호 = 칸 제목 번호. 숨긴 칸 번호를 비워 두지 않는다.
- 데이터가 없는 칸은 숨긴다. 이번 작업에서 새 데이터를 수집하지 않는다.
- 공개 URL·가이드 링크·SEO 메타(title·description·canonical)·검색용 초기 HTML은 그대로.
- 기존 정보는 하나도 화면에서 빠지면 안 된다. 위치만 옮긴다.
- 글자 크기 하한: 본문 16px, 라벨 12px, 배지 11px. 색·카드 모양은 `DESIGN.md`를 따른다.
- 히어로: 768px(`md`) 이상 왼쪽 아트, 오른쪽 프로필(`md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`). 좁으면 세로.
- 각 허브 변경은 AGENTS.md 순서(typecheck → build → diff → commit → push → CI 3개·Cloudflare 확인)를 마친 뒤 다음 허브로 넘어간다. `rira-verify-deploy` 스킬을 쓴다.
- 허브마다 방문자가 체감하는 변경이므로 공지 초안을 완료 보고에 넣고, 사용자가 확인한 뒤에만 올린다.
- Aniimo 상세는 대상이 아니다.
- 페이지 전환·로딩 속도가 나빠지면 안 된다. 빌드의 `perf:audit` 결과가 이전과 같거나 낫고, HSR·WW·NTE 적용 뒤에는 `rira-performance-check`로 상세 페이지 하나씩 확인한다. 기존 `DeferredSection`·`lazy` 지연 로딩은 그대로 둔다.

## Review Focus

1. 옛 앵커로 들어온 주소(`#overview`, `#synergy`, `#resonance-chain` 등): 새 칸으로 스크롤돼야 한다 → Task 3 테스트.
2. 칸이 하나도 없는 캐릭터(아주르 미정리 캐릭터, GF2 `parsed` 없음): 바로 가기를 그리지 않고 히어로만 보여야 한다 → Task 3·4 테스트.
3. 파티가 없는 캐릭터(`hasParties` false): 번호가 건너뛰지 않아야 한다 → Task 1 테스트, Task 6 테스트.
4. 좁은 화면(375px): 바로 가기가 가로 스크롤되고 페이지 전체 가로 넘침이 없어야 한다 → 허브 Task마다 브라우저 확인.
5. 하위 컴포넌트 안에 남은 하드코딩 번호(`'07'`, `sectionNum` 등): 새 번호와 섞여 보이면 안 된다 → 허브 Task마다 `grep` 확인 단계.

---

### Task 1: 칸 규칙 모듈

**Files:**
- Create: `common-hub/components/characterDetail/slots.ts`
- Test: `tests/character-detail-slots.test.ts`

**Interfaces:**
- Produces:
  - `type DetailSlotId = 'profile' | 'stats' | 'growth' | 'skills' | 'gear' | 'party' | 'gallery' | 'terms'`
  - `DETAIL_SLOT_ORDER: readonly DetailSlotId[]`(위 순서)
  - `DETAIL_SLOT_TITLES: Record<DetailSlotId, string>` = 프로필·능력치·육성·스킬·장비·파티·일러스트·용어
  - `numberSlots(present: Partial<Record<DetailSlotId, boolean>>): Array<{ id: DetailSlotId; num: number; title: string }>`
  - `LEGACY_DETAIL_ANCHORS: Record<string, DetailSlotId>`
  - `resolveDetailAnchor(hash: string): DetailSlotId | null`

- [ ] **Step 1: 실패하는 테스트 작성**

```ts
import { describe, expect, it } from 'vitest';
import { numberSlots, resolveDetailAnchor } from '../common-hub/components/characterDetail/slots';

describe('character detail slots', () => {
  it('numbers only present slots in fixed order', () => {
    expect(numberSlots({ terms: true, skills: true, profile: true, gallery: true, gear: false }))
      .toEqual([
        { id: 'profile', num: 1, title: '프로필' },
        { id: 'skills', num: 2, title: '스킬' },
        { id: 'gallery', num: 3, title: '일러스트' },
        { id: 'terms', num: 4, title: '용어' },
      ]);
  });
  it('does not skip numbers when party is missing', () => {
    const ids = numberSlots({ profile: true, stats: true, growth: true, skills: true, gear: true, party: false, gallery: true, terms: true });
    expect(ids.map(s => `${s.num} ${s.title}`)).toEqual(['1 프로필', '2 능력치', '3 육성', '4 스킬', '5 장비', '6 일러스트', '7 용어']);
  });
  it('maps legacy anchors to new slots', () => {
    expect(resolveDetailAnchor('#overview')).toBe('profile');
    expect(resolveDetailAnchor('#materials')).toBe('growth');
    expect(resolveDetailAnchor('#equipment')).toBe('gear');
    expect(resolveDetailAnchor('#synergy')).toBe('party');
    expect(resolveDetailAnchor('#resonance-chain')).toBe('skills');
    expect(resolveDetailAnchor('#console-layout')).toBe('skills');
    expect(resolveDetailAnchor('#skins')).toBe('gallery');
    expect(resolveDetailAnchor('#bond')).toBe('gear');
    expect(resolveDetailAnchor('#positions')).toBe('profile');
    expect(resolveDetailAnchor('#gear')).toBe('gear');
    expect(resolveDetailAnchor('#unknown')).toBeNull();
  });
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run tests/character-detail-slots.test.ts` → 모듈 없음으로 FAIL.
- [ ] **Step 3: `slots.ts` 구현** — `LEGACY_DETAIL_ANCHORS` 값: overview→profile, positions→profile, materials→growth, resonance-chain·console-layout·mind·helix·oath→skills, equipment·bond→gear, synergy→party, skins→gallery. `resolveDetailAnchor`는 앞의 `#`를 떼고 `decodeURIComponent` 후 새 id 자체이거나 옛 앵커면 반환.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS.
- [ ] **Step 5: commit** — `feat(common): add shared character-detail slot rules`. 이 Task는 화면 변경이 없으니 Task 3까지 묶어 push해도 된다.

### Task 2: 번호형 고정 바로 가기

**Files:**
- Modify: `common-hub/components/DetailStickyNav.tsx`
- Test: `tests/detail-sticky-scroll.test.tsx`(케이스 추가)

**Interfaces:**
- Consumes: 없음
- Produces: `StickyNavTab`에 `num?: number` 추가, `DetailStickyNavProps`에 `variant?: 'pills' | 'numbered'`(기본 `'pills'`). `numbered`일 때 버튼 텍스트는 `${num} ${label}`, 넓은 화면(`lg`)은 탭 수만큼 같은 폭 grid, 좁으면 가로 스크롤.

- [ ] **Step 1: 실패하는 테스트 추가**

```tsx
it('renders numbered tabs in an even grid', () => {
  render(<><section id="profile"/><section id="skills"/><DetailStickyNav variant="numbered" tabs={[{ id: 'profile', label: '프로필', num: 1 }, { id: 'skills', label: '스킬', num: 2 }]}/></>);
  expect(screen.getByRole('button', { name: '1 프로필' })).toBeTruthy();
  expect(screen.getByRole('button', { name: '2 스킬' })).toBeTruthy();
  const grid = screen.getByRole('button', { name: '1 프로필' }).parentElement!;
  expect(grid.style.gridTemplateColumns).toBe('repeat(2, minmax(0, 1fr))');
});
```

- [ ] **Step 2: 실패 확인** — `npx vitest run tests/detail-sticky-scroll.test.tsx` → 새 케이스 FAIL, 기존 케이스 PASS.
- [ ] **Step 3: 구현** — 기본(`pills`) 화면은 한 글자도 바꾸지 않는다. `numbered`는 목업 모양(`rounded-xl border border-white/10 bg-[#121212]`, 번호는 강조색, 활성 탭은 강조색 배경) 그대로.
- [ ] **Step 4: 통과 확인** — 같은 명령 → 전체 PASS.
- [ ] **Step 5: commit** — `feat(common): numbered variant for detail sticky nav`.

### Task 3: 상세 화면 뼈대 컴포넌트

**Files:**
- Create: `common-hub/components/characterDetail/CharacterDetailLayout.tsx`
- Create: `common-hub/components/characterDetail/DetailSubHeading.tsx`
- Test: `tests/character-detail-layout.test.tsx`

**Interfaces:**
- Consumes: Task 1 `numberSlots`, `resolveDetailAnchor`, `DetailSlotId`; Task 2 `DetailStickyNav variant="numbered"`.
- Produces:
  - `CharacterDetailLayout` props:
    - `accent: string`
    - `art: React.ReactNode` (히어로 왼쪽)
    - `heading: React.ReactNode` (히어로 오른쪽 위: 게임명·이름·부제·배지·가이드 버튼·공유 버튼)
    - `profile: React.ReactNode | null` (히어로 오른쪽 "N 프로필" 아래 내용. null이면 프로필 칸과 바로 가기를 그리지 않음)
    - `sections: Partial<Record<Exclude<DetailSlotId, 'profile'>, { content: React.ReactNode; note?: string }>>`
    - `children?: React.ReactNode` (칸 아래 공통 꼬리: 오류 제보·리뷰 보드·작성 기준 문구)
  - `DetailSubHeading` props: `{ title: string; note?: string; id?: string }` — 칸 안 하위 제목(h3, 번호 없음).
  - 칸 요소: `<section id={slotId} aria-labelledby={`${slotId}-h`}>`, 머리글은 `num`과 `title`.
  - 마운트 시 `location.hash`를 `resolveDetailAnchor`로 바꿔 그 칸으로 스크롤.

- [ ] **Step 1: 실패하는 테스트 작성** — 케이스 3개:
  - `profile`, `skills`, `terms`만 넘기면 바로 가기 버튼 이름이 `['1 프로필', '2 스킬', '3 용어']`이고, `#skills` 머리글 텍스트에 `2`와 `스킬`이 있다.
  - `profile={null}`, `sections={}`면 `queryAllByRole('button')`이 0개이고 `art`는 보인다.
  - `window.location.hash = '#synergy'`, `party` 칸이 있을 때 렌더 후 `window.scrollTo`가 호출된다(`vi.spyOn(window, 'scrollTo')`).
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/character-detail-layout.test.tsx` → FAIL.
- [ ] **Step 3: 구현** — 히어로 grid와 "N 프로필" 제목은 목업 `.tmp/mockups/character-detail.html`의 `#profile` 마크업을 따른다. 바로 가기는 `PageHeader` 다음, 히어로 앞에 둔다.
- [ ] **Step 4: 통과 확인** — 같은 명령 → PASS. `npm run typecheck` → 오류 0.
- [ ] **Step 5: commit·push** — `feat(common): shared character-detail layout`. 아직 어떤 페이지도 쓰지 않으므로 화면 변화 없음. typecheck·build·`git diff --check` 후 push.

### Task 4: 아주르 적용

**Files:**
- Modify: `azur-hub/pages/CharacterDetail.tsx`
- Test: `tests/azur-character-detail.test.tsx`(새로)

**Interfaces:**
- Consumes: Task 3 `CharacterDetailLayout`, `DetailSubHeading`.

칸 매핑:
- profile: 전략 직업·원소·등급 카드, 종족·소속·생일·키보 친구·출시 버전, 언어별 표기·성우, 소개 문단, 전투 포지션(이름은 칩, 설명은 칩 아래 목록 — 설명을 지우지 않는다).
- skills: 기존 스킬 카드 5개. 조율 데이터 필드가 없으므로 조율 하위 칸은 만들지 않는다.
- gear·growth·stats·party: 데이터 없음 → 넘기지 않음.
- gallery: 기존 일러스트 목록.
- terms: 기존 용어 목록(있을 때만).
- `!ready`일 때: `profile`에 "아직 정리하지 않은 캐릭터" 안내를 넣고 `sections={}`.

- [ ] **Step 1: 실패하는 테스트** — `MemoryRouter`로 `/gallery/azur/character/아비` 렌더 → 바로 가기 이름 `['1 프로필', '2 스킬', '3 일러스트', '4 용어']`, `#positions` 요소 없음, 프로필 안에 포지션 이름 텍스트 존재. 이름만 있는 캐릭터 하나(`ready` false)를 골라 버튼 0개.
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/azur-character-detail.test.tsx` → FAIL.
- [ ] **Step 3: 페이지를 `CharacterDetailLayout`으로 바꾸기** — 공유·이미지 저장 버튼과 `cardRef`(캡처 영역 = 히어로)는 유지. SEO·PageHeader·리뷰 보드·제보 모달·`AZUR_DATA_NOTE`는 그대로.
- [ ] **Step 4: 통과 확인** — 같은 명령 + `npm test` → 전체 PASS.
- [ ] **Step 5: 화면 확인** — 내장 브라우저로 1280px·375px에서 아비·노노 상세를 열어 히어로 좌우 배치, 번호, 가로 넘침 없음(`document.documentElement.scrollWidth === innerWidth`), `#positions` 주소가 프로필로 가는지 본다. 스크린샷을 남긴다.
- [ ] **Step 6: 검증·배포** — `rira-verify-deploy`(typecheck → build → diff → commit `feat(azur): shared character-detail layout` → push → CI 3개·Cloudflare·실제 페이지). 공지 초안을 보고에 넣는다.

### Task 5: GF2 적용

**Files:**
- Modify: `gf2-hub/pages/DollDetail.tsx`
- Test: `tests/gf2-doll-detail.test.tsx`(새로)

칸 매핑:
- profile: 히어로의 기존 기본 정보.
- stats: 기존 `#stats`.
- skills: 스킬 → `DetailSubHeading` "마인드 보강"(note 중추 Ⅰ~Ⅵ) → "뉴럴 헬릭스" → "결약 보상"(있을 때).
- gear: 결합키와 리몰딩 코어.
- gallery: 의상(있을 때).
- terms: 용어(있을 때).
- 파일 안 `Section`·`num()`은 지운다.

- [ ] **Step 1: 실패하는 테스트** — 결약 보상·의상·용어가 모두 있는 인형 하나로 렌더 → 바로 가기 `['1 프로필', '2 능력치', '3 스킬', '4 장비', '5 일러스트', '6 용어']`; 스킬 칸 안 h3 순서 `['마인드 보강', '뉴럴 헬릭스', '결약 보상']`. (육성 재화 데이터가 GF2에 없으면 3이 스킬이다. 있으면 육성을 넣고 번호를 맞춘다.)
- [ ] **Step 2: 실패 확인** — `npx vitest run tests/gf2-doll-detail.test.tsx` → FAIL.
- [ ] **Step 3: 구현.**
- [ ] **Step 4: 통과 확인** — 같은 명령 + `npm test`.
- [ ] **Step 5: 화면 확인** — 1280px·375px, `#mind`·`#skins` 주소 이동 확인, 스크린샷.
- [ ] **Step 6: 검증·배포** — commit `feat(gf2): shared character-detail layout`, 공지 초안.

### Task 6: HSR 적용

**Files:**
- Modify: `hsr-hub/pages/CharacterDetail.tsx`
- Modify: `hsr-hub/components/SkillAndEidolonSection.tsx`(번호 배지 h2 → `DetailSubHeading`)
- Modify: `common-hub/components/SynergyDeck.tsx`(`hideHeader?: boolean` 추가, 뼈대가 머리글을 그릴 때 true)
- Modify: `hsr-hub/components/HsrEntityGraphSection.tsx`(번호 머리글이 있으면 같은 방식으로 제거)
- Test: `tests/hsr-character-runtime.test.tsx`(케이스 추가)

칸 매핑:
- profile: 기존 overview 오른쪽 정보 + "캐릭터 프로필 & 성우 정보" 내용 + 가이드 버튼(히어로 heading).
- stats, growth(육성 재료), gear(종결 장비), party(추천 파티, `hasParties`일 때).
- skills 안 순서: 스킬 정보 → 기억 정령(있을 때) → 행적(추가 능력 & 속성 보너스) → 성혼 → EX 성혼(있을 때).
- gallery: 캐릭터 기본 이미지(히어로에 쓰는 것과 같은 파일)를 넣는다. 항상 보인다.
- terms: `specialTerms` 중 이 캐릭터 스킬·행적·성혼 본문에 실제로 나오는 용어만. 하나도 없으면 칸을 넘기지 않는다.
- `hsrSynergySectionNum` 계산은 지운다.

- [ ] **Step 1: 실패하는 테스트** — 바로 가기에 `일러스트`가 있고 그 칸에 기본 이미지 `img`가 있다. 파티 있는 캐릭터 하나: 바로 가기에 `'6 파티'`가 있다. 파티 없는 캐릭터 하나: 파티 버튼이 없고 마지막 번호가 하나 줄어든다. 스킬 칸 h3 순서에서 "추가 능력 & 속성 보너스"가 "성혼"보다 앞.
- [ ] **Step 2: 실패 확인.**
- [ ] **Step 3: 구현.**
- [ ] **Step 4: 남은 번호 검사** — `grep -nE "'0[0-9]'|sectionNum|hasServant \? '0" hsr-hub/components/SkillAndEidolonSection.tsx hsr-hub/pages/CharacterDetail.tsx` → 결과 없음. 테스트 + `npm test` PASS.
- [ ] **Step 5: 화면 확인** — 기억 정령·EX 성혼이 있는 캐릭터와 없는 캐릭터 각 1명, 1280px·375px, `#overview`·`#synergy` 주소 이동, 스크린샷.
- [ ] **Step 6: 검증·배포** — `rira-seo-check`로 상세 페이지 초기 HTML의 title·description·canonical이 이전과 같은지 확인. commit `feat(hsr): shared character-detail layout`, 공지 초안.

### Task 7: WW 적용

**Files:**
- Modify: `ww-hub/pages/CharacterDetail.tsx`
- Modify: `ww-hub/components/WuwaSkillSection.tsx`, `ww-hub/components/WuwaResonanceChain.tsx`, `ww-hub/components/WuwaSkillInput.tsx`(h2 머리글 → `DetailSubHeading`)
- Modify: `ww-hub/components/WwEntityGraphSection.tsx`(번호 머리글이 있으면 제거)
- Test: `tests/ww-character-detail.test.tsx`(새로)

칸 매핑:
- profile: overview 정보 + 프로필 & 성우 정보 + 언어별 표기 + 전투 역할.
- stats, growth, gear(무기·에코), party(`SynergyDeck hideHeader`).
- skills 안 순서: 스킬 입력 가이드 → 스킬 정보 → 공명 체인. 포르테는 넣지 않는다(장비 세팅에 있음).
- gallery: 기본 일러스트 + 스킨(있을 때).

- [ ] **Step 1: 실패하는 테스트** — 스킬 칸 h3 순서 `['스킬 입력 가이드', '스킬 정보', '공명 체인']`, 바로 가기에 `일러스트` 존재, 번호 연속, 프로필 칸 안에 "언어별 표기"·"전투 역할" 텍스트. 데이터 테스트 하나 추가: `ww-hub/data/generated/characters.json`의 모든 캐릭터가 `skillInput.overview`(빈 문자열 아님)와 `skillInput.inputs`(1개 이상)를 가진다 — 스킬 입력 가이드는 필수.
- [ ] **Step 2~4:** 실패 확인 → 구현 → `grep -n 'sectionNum="0' ww-hub/pages/CharacterDetail.tsx` 결과 없음 + 테스트 PASS.
- [ ] **Step 5: 화면 확인** — 1280px·375px, `#resonance-chain` 주소 이동, 스크린샷.
- [ ] **Step 6: 검증·배포** — `rira-seo-check` 메타 비교, commit `feat(ww): shared character-detail layout`, 공지 초안.

### Task 8: NTE 적용

**Files:**
- Modify: `nte-hub/pages/CharacterDetail.tsx`
- Modify: `nte-hub/components/NTESkillAndAwakeningSection.tsx`, `nte-hub/components/NTEConsoleLayoutSection.tsx`(h2 → `DetailSubHeading`)
- Modify: `nte-hub/components/NteEntityGraphSection.tsx`(번호 머리글이 있으면 제거)
- Test: `tests/nte-character-head.test.tsx`(케이스 추가)

칸 매핑:
- profile: overview 정보.
- stats, growth, gear(카트리지·전용 아크), party.
- skills 안 순서: 스킬 정보 → 각성 → 공명(있을 때) → 콘솔 배치. 콘솔 배치는 지금 스킬 앞에 있으므로 뒤로 옮긴다.

- [ ] **Step 1: 실패하는 테스트** — 스킬 칸 h3 순서 `['스킬 정보', '각성', '공명', '콘솔 배치']`(공명 있는 캐릭터), 바로 가기 번호 연속.
- [ ] **Step 2~4:** 실패 확인 → 구현 → 테스트 + `npm test` PASS.
- [ ] **Step 5: 화면 확인** — 1280px·375px, `#console-layout` 주소 이동, 스크린샷.
- [ ] **Step 6: 검증·배포** — `rira-seo-check` 메타 비교, commit `feat(nte): shared character-detail layout`, 공지 초안.
