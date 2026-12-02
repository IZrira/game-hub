# Rira Game Hub 공통 컴포넌트 레지스트리

이 문서는 컴포넌트의 위치와 역할을 관리한다. 시각·UX 정책은 루트 `DESIGN.md`를 따르며 충돌 시 `DESIGN.md`가 우선한다.

## 작업 규칙

1. 사용 전에 실제 Props 인터페이스를 확인한다.
2. 같은 역할의 컴포넌트를 새로 만들지 않는다.
3. 차이가 작으면 기존 컴포넌트에 의미 기반 variant 또는 Props를 추가한다.
4. 공통화가 게임별 정보 계층을 훼손하면 게임 전용 컴포넌트를 유지한다.
5. 새 공통 컴포넌트를 추가하거나 경로를 바꾸면 이 문서를 갱신한다.

## 레이아웃과 내비게이션

- `PageHeader` — `common-hub/components/PageHeader.tsx`: 현재 게임, 카테고리와 제목. 허브 메뉴가 있는 화면에서는 메뉴가 이 줄 안으로 들어오고(`HubNavSlot`), 경로는 게임 이름까지만 보인다. 넓은 화면은 한 줄, 좁은 화면은 메뉴가 둘째 줄이다. 기본은 고정하지 않고 고정 버튼(핀)으로 켠다(2026-12-02).
- `DetailStickyNav` — `common-hub/components/DetailStickyNav.tsx`: 긴 상세 페이지의 섹션 이동
- `GallerySidebar` — `common-hub/components/GallerySidebar.tsx`: 게임 허브 내부 도감·공략 이동. 모든 화면 크기에서 가로 메뉴 한 줄이며, `PageHeader`가 있으면 그 줄 안에 그린다(2026-12-02, 왼쪽 세로 메뉴 폐지). 애니모·아주르·소녀전선2는 같은 모양의 허브별 가로 메뉴(`AniimoMobileNav`, `AzurMobileNav`, `Gf2MobileNav`)를 쓴다.
- `SkillTabs` — `common-hub/components/SkillTabs.tsx`: 긴 스킬·성혼·각성·공명 체인 목록을 탭으로 하나씩 보여 준다. 화살표·Home·End로 옮기고, "모두 펼치기"로 전체를 본다. 숨긴 칸도 문서에 남긴다. HSR 추가 능력·성혼, 명조 공명 체인, 이환 각성·공명, GF2·아주르 스킬, 아주르 키보 스킬이 쓴다(2026-12-02).
- `ListSummary` — `common-hub/components/ListSummary.tsx`: 목록 제목 아래 한 줄 안내. 전체 개수와 필터 결과 개수(화면 읽기에 알림), 칩 쓰는 법, 도움말 링크(예: HSR 용어 사전)를 보여 준다. 결과가 0개면 "검색 조건 초기화" 버튼을 낸다(2026-12-02).
- `GameSwitcher` — `common-hub/components/GameSwitcher.tsx`: 헤더 로고 옆 게임 전환(넓은 화면). 현재 게임을 보여 주고 다섯 허브로 바로 간다. 좁은 화면은 메뉴 서랍 맨 위에 같은 목록이 있다. `currentGameId(pathname)`로 현재 게임을 읽는다(2026-12-02).
- `CharacterDetailLayout` — `common-hub/components/characterDetail/CharacterDetailLayout.tsx`: 다섯 허브 공용 캐릭터 상세 뼈대. 1280px 이상에서는 능력치·육성을 전체 폭으로 두고, 그 아래 스킬·장비·파티 옆에 일러스트 열(스크롤을 따라옴)을 붙인다. 용어는 두 단 아래 본문 전체 폭에 둔다(사용자 결정). 좁은 화면은 번호 순서대로 한 줄이다(2026-12-02).
- `ThemeToggle` — `common-hub/components/ThemeToggle.tsx`: 머리글(넓은 화면)과 모바일 상단 버튼 줄의 흰 배경·어두운 배경 전환 버튼. 상태는 `useTheme()`(`common-hub/hooks/useTheme.ts`)가 가지며, 저장값이 없으면 기기 설정을 따른다. 첫 그림 전 테마는 `index.html` 첫 스크립트가 정한다. 색 규칙은 DESIGN.md "흰 배경 테마"(2026-12-02).
- `AzurSkillLevelText` — `azur-hub/components/AzurSkillLevels.tsx`: 아주르 스킬 레벨(1~12) 슬라이더와 ± 버튼. 공식 문구는 그대로 두고 레벨에 따라 바뀌는 수치만 바탕색으로 강조한다. 값은 `azur-hub/data/skill-levels.json`(공개 자료를 기존 문구의 기준 레벨 수치와 대조해 맞는 것만)이고, 기본 능력치는 `LevelStats`로 레벨 1·20·30·…·100을 보여 준다(2026-12-02).
- `ChainCard` — `common-hub/components/characterDetail/ChainCard.tsx`: 성혼(HSR)·공명 체인(명조)·각성(이환) 공용 카드. 왼쪽 원형 아이콘·단계 배지(E01·R1·각성 1)·이름, 오른쪽 효과 설명(같은 글자 크기). 탭 이름은 단계만 적는다(2026-12-02).
- `FilterChips` — `common-hub/components/FilterChips.tsx`: 목록 화면 공용 필터. 선택지를 모두 펼친 칩 한 줄("전체"가 첫 칩)이며 `counts`·`total`로 개수를 붙인다. `countBy(items, getValue)`로 개수를 센다. 드롭다운 필터를 새로 만들지 않는다(2026-12-02). 아이콘이 필요하면 `renderOption`을 쓴다. HSR·명조·이환·애니모·아주르 목록이 모두 이 칩을 쓴다.
- `HubIntro` — `common-hub/components/HubIntro.tsx`: 허브의 게임명·설명·실제 집계 수치·검색·바로가기. `title`, `description`, `stats: { label, value }[]`, `searchPath`, `searchLabel`, `links: { label, to }[]`를 받는다. 검색 경로는 내부 기존 도감으로 지정하며 `search` query를 전달한다. 게임별 콘텐츠 순서는 DESIGN.md를 따른다.
- `ReviewedGuideHighlights` — `common-hub/components/ReviewedGuideHighlights.tsx`: 공개된 가이드 요약만 사용한다. `gameId`, `accentClassName?`, `variant?: 'cards' | 'list'`; 허브 홈은 목록형을 사용한다.

- `StatRow` — `common-hub/components/StatRow.tsx`: 캐릭터·무기 상세의 기본 능력치 한 줄. `label`, `value: string | number`, `color`(게임 강조색). 카드가 아닌 구분선 줄이다.

## 이미지와 아이템

- `LazyImage` — `common-hub/components/LazyImage.tsx`: 지연 로딩, 크기 안정화와 fallback
- `ItemIcon` — `common-hub/components/ItemIcon.tsx`: 게임별 아이템·장비·재료 이미지와 상호작용
- `HsrItemIcon` — `hsr-hub/components/HsrItemIcon.tsx`: HSR 재료 이미지 규칙 처리
- `WwItemIcon` — `ww-hub/components/WwItemIcon.tsx`: WW 아이템 이미지 규칙 처리

## 콘텐츠와 상태

- `SEO` — `common-hub/components/SEO.tsx`: title, description, canonical, OG와 구조화 데이터
- `AdPlaceholder` — `common-hub/components/AdPlaceholder.tsx`: 광고 영역의 크기와 배치 안정화
- Loading fallback / Empty state — 기존 공통 구현을 먼저 검색하고 UX 체크리스트 적용

이 레지스트리는 모든 컴포넌트를 나열하는 자동 목록이 아니다. 여러 허브에서 재사용하거나 작업자가 우선 확인해야 하는 핵심 컴포넌트를 관리한다.
