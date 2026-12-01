import React, { useEffect, useMemo } from 'react';
import DetailStickyNav from '../DetailStickyNav';
import { type DetailSlotId, numberSlots, resolveDetailAnchor } from './slots';

type BodySlotId = Exclude<DetailSlotId, 'profile'>;

export interface DetailSlotContent {
  content: React.ReactNode;
  /** 칸 제목 옆 짧은 설명(예: "광추 · 유물"). */
  note?: string;
}

export interface CharacterDetailLayoutProps {
  /** 게임 강조색(번호·활성 탭). */
  accent: string;
  /** 히어로 왼쪽 캐릭터 아트. */
  art: React.ReactNode;
  /** 히어로 오른쪽 위: 게임명·이름·부제·배지·가이드 버튼 등. */
  heading: React.ReactNode;
  /** "N 프로필" 아래 내용. null이면 프로필 칸과 그 번호를 만들지 않는다. */
  profile: React.ReactNode | null;
  /** 프로필 외 칸. 넘긴 칸만 보이고, 보이는 칸만 차례로 번호를 받는다. */
  sections: Partial<Record<BodySlotId, DetailSlotContent>>;
  /** 칸 아래 공통 꼬리(오류 제보·리뷰 보드 등). */
  children?: React.ReactNode;
  /** 히어로 영역 참조(이미지 저장 캡처 등). */
  heroRef?: React.Ref<HTMLElement>;
}

const SlotBadge: React.FC<{ num: number; accent: string; size: 'sm' | 'md' }> = ({ num, accent, size }) => (
  <span
    className={`flex shrink-0 items-center justify-center rounded-full border font-bold tabular-nums ${
      size === 'md' ? 'h-7 w-7 text-xs' : 'h-6 w-6 text-[11px]'
    }`}
    style={{ borderColor: accent, color: accent }}
    aria-hidden="true"
  >
    {num}
  </span>
);

/** 다섯 허브 공용 캐릭터 상세 뼈대: 고정 바로 가기 → 히어로(아트 + 프로필) → 번호 칸들. */
export const CharacterDetailLayout: React.FC<CharacterDetailLayoutProps> = ({
  accent,
  art,
  heading,
  profile,
  sections,
  children,
  heroRef,
}) => {
  const hasProfile = profile != null;
  const sectionKeys = Object.keys(sections).sort().join(',');
  const slots = useMemo(() => {
    const present: Partial<Record<DetailSlotId, boolean>> = { profile: hasProfile };
    for (const key of Object.keys(sections) as BodySlotId[]) present[key] = sections[key] != null;
    return numberSlots(present);
    // sections 객체는 렌더마다 새로 만들어지므로 들어 있는 칸 목록으로만 다시 계산한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasProfile, sectionKeys]);
  const tabs = useMemo(() => slots.map((s) => ({ id: s.id, label: s.title, num: s.num })), [slots]);
  const profileNum = slots.find((s) => s.id === 'profile')?.num;

  // 옛 앵커(#overview, #synergy 등)나 새 앵커로 들어오면 해당 칸으로 스크롤한다.
  useEffect(() => {
    const scrollToHash = () => {
      const target = resolveDetailAnchor(window.location.hash);
      if (!target) return;
      const el = document.getElementById(target);
      if (!el) return;
      // 고정 바로 가기가 붙는 위치(top)와 높이만큼 비워 칸 제목이 가려지지 않게 한다.
      const nav = document.querySelector<HTMLElement>('[data-detail-nav]');
      const navTop = nav ? parseFloat(getComputedStyle(nav).top) : NaN;
      const offset = nav && Number.isFinite(navTop) && nav.offsetHeight ? navTop + nav.offsetHeight + 24 : 140;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset });
    };
    scrollToHash();
    // 위쪽 칸이 늦게 그려지면(지연 로딩) 대상이 밀리므로, 사용자가 직접 스크롤하기 전까지 두 번 더 맞춘다.
    const timers = window.location.hash ? [500, 1500].map((ms) => window.setTimeout(scrollToHash, ms)) : [];
    const stop = () => timers.forEach((id) => window.clearTimeout(id));
    const userEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    userEvents.forEach((type) => window.addEventListener(type, stop, { once: true, passive: true }));
    window.addEventListener('hashchange', scrollToHash);
    return () => {
      stop();
      userEvents.forEach((type) => window.removeEventListener(type, stop));
      window.removeEventListener('hashchange', scrollToHash);
    };
  }, [sectionKeys]);

  return (
    <>
      {tabs.length > 0 && <DetailStickyNav variant="numbered" tabs={tabs} activeColor={accent} />}

      <section
        ref={heroRef}
        id={hasProfile ? 'profile' : undefined}
        aria-labelledby={hasProfile ? 'profile-h' : undefined}
        className="mt-4 grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="min-w-0">{art}</div>
        <div className="flex min-w-0 flex-col">
          {heading}
          {hasProfile && profileNum != null && (
            <>
              <div className="mt-6 flex items-center gap-2">
                <SlotBadge num={profileNum} accent={accent} size="sm" />
                <h2 id="profile-h" className="text-lg font-bold text-white">프로필</h2>
              </div>
              <div className="mt-3">{profile}</div>
            </>
          )}
        </div>
      </section>

      {slots
        .filter((s) => s.id !== 'profile')
        .map((slot) => {
          const data = sections[slot.id as BodySlotId]!;
          return (
            <section
              key={slot.id}
              id={slot.id}
              aria-labelledby={`${slot.id}-h`}
              className="mt-4 scroll-mt-40 border-t border-white/5"
            >
              <div className="flex items-center gap-3 py-4">
                <SlotBadge num={slot.num} accent={accent} size="md" />
                <h2 id={`${slot.id}-h`} className="text-xl font-bold text-white">{slot.title}</h2>
                {data.note && <span className="text-sm text-gray-400">{data.note}</span>}
              </div>
              <div className="pb-6">{data.content}</div>
            </section>
          );
        })}

      {children}
    </>
  );
};

export default CharacterDetailLayout;
