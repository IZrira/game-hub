import React, { useRef } from 'react';

/**
 * 캐릭터 상세 스킬 칸 공용 모양(2026-12-03 사용자 요청: 아주르처럼 스킬을 한눈에).
 * - 탭: 아이콘·분류·스킬 이름 카드, 좁은 화면에서도 모든 탭이 보이게 줄을 바꿔 깐다.
 * - 본문: 아이콘·분류·이름을 한 줄 머리로 두고 작은 글씨·좁은 간격으로 촘촘히 보여 준다. 문구는 줄이지 않는다.
 */

export const SKILL_CARD_TAB_GRID = 'grid min-w-0 flex-1 basis-full grid-cols-2 gap-1.5 sm:grid-cols-3 lg:basis-0 lg:grid-cols-5';

export const skillCardTabClass = (selected: boolean, accent?: string) =>
  `flex min-h-14 min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent ${
    selected
      ? `${accent ? '' : 'border-brand-primary/40 bg-brand-primary/15 '}text-white`
      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25 hover:text-white'
  }`;

export const skillCardTabStyle = (selected: boolean, accent?: string): React.CSSProperties | undefined =>
  selected && accent ? { borderColor: `color-mix(in srgb, ${accent} 55%, transparent)`, backgroundColor: `color-mix(in srgb, ${accent} 12%, transparent)` } : undefined;

/** 탭 카드 안 글자(분류 + 이름). */
export const SkillCardTabText: React.FC<{ kind?: string; name: string }> = ({ kind, name }) => (
  <span className="flex min-w-0 flex-col">
    {kind && <span className="text-[11px] font-bold leading-tight text-gray-400">{kind}</span>}
    <span className="truncate text-sm font-bold leading-snug">{name}</span>
  </span>
);

/** 아이콘 바탕(흰 글리프 아이콘이 흰 배경에서도 보이게 어두운 원). */
export const SkillIconFrame: React.FC<{ size?: 'tab' | 'head'; children: React.ReactNode; style?: React.CSSProperties }> = ({ size = 'tab', children, style }) => (
  <span
    aria-hidden
    style={style}
    className={size === 'tab'
      ? 'grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[light-dark(#e3ebf2,#0f1820)] [&>img]:h-[80%] [&>img]:w-[80%] [&>img]:rounded-full [&>img]:object-contain [&>svg]:text-gray-400'
      : 'grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-[light-dark(#e3ebf2,#0f1820)] md:h-14 md:w-14 [&>img]:h-[78%] [&>img]:w-[78%] [&>img]:object-contain [&>svg]:text-gray-400'}
  >
    {children}
  </span>
);

export interface SkillCardTabItem { id: string; kind?: string; name: string; icon: React.ReactNode }

/** 분류별 스킬 탭(카드). 화살표·Home·End로 옮겨 다닌다. */
export const SkillCardTabList: React.FC<{
  label: string;
  items: SkillCardTabItem[];
  active: string;
  onChange: (id: string) => void;
  accent?: string;
  panelId?: string;
}> = ({ label, items, active, onChange, accent, panelId }) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = Math.max(0, items.findIndex(item => item.id === active));
  const move = (next: number) => {
    const target = (next + items.length) % items.length;
    onChange(items[target].id);
    refs.current[target]?.focus();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); move(index + 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); move(index - 1); }
    else if (event.key === 'Home') { event.preventDefault(); move(0); }
    else if (event.key === 'End') { event.preventDefault(); move(items.length - 1); }
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={SKILL_CARD_TAB_GRID}>
      {items.map((item, i) => {
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            ref={node => { refs.current[i] = node; }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            title={item.name}
            onClick={() => onChange(item.id)}
            className={skillCardTabClass(selected, accent)}
            style={skillCardTabStyle(selected, accent)}
          >
            <SkillIconFrame>{item.icon}</SkillIconFrame>
            <SkillCardTabText kind={item.kind} name={item.name} />
          </button>
        );
      })}
    </div>
  );
};

/** 스킬 한 장: 아이콘·분류·이름 머리 + 작은 태그 + 촘촘한 본문. */
export const CompactSkillCard: React.FC<{
  icon: React.ReactNode;
  kind?: React.ReactNode;
  name: React.ReactNode;
  tags?: React.ReactNode;
  children: React.ReactNode;
}> = ({ icon, kind, name, tags, children }) => (
  <article className="space-y-3 rounded-2xl border border-white/10 bg-brand-dark p-4 md:p-5">
    <header className="flex items-center gap-3">
      <SkillIconFrame size="head">{icon}</SkillIconFrame>
      <div className="min-w-0">
        {kind && <p className="text-xs font-bold text-gray-400">{kind}</p>}
        <h3 className="text-lg font-black leading-tight text-white md:text-xl">{name}</h3>
        {tags && <div className="mt-1 flex flex-wrap items-center gap-1.5">{tags}</div>}
      </div>
    </header>
    {/* 허브별 본문 렌더러가 넣는 큰 소제목(mt-5·text-lg)과 블록 뒤 빈 줄(br)을 이 칸에서만 좁힌다. */}
    <div className="whitespace-pre-line text-sm leading-6 text-gray-200 md:text-[15px] [&>div+br]:hidden [&_.mt-5]:mt-3 [&_.text-lg]:text-base">{children}</div>
  </article>
);

/** 머리 아래 작은 태그(분류·SP·에너지 등). */
export const SkillTag: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${className || 'border-white/10 bg-white/5 text-gray-300'}`}>{children}</span>
);
