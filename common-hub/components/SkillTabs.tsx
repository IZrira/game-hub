import React, { useId, useRef, useState } from 'react';

export interface SkillTabItem {
  key: string;
  /** 탭 글자(짧게). */
  label: string;
  /** 탭 글자 앞 작은 아이콘(선택). */
  icon?: React.ReactNode;
  /** 탭 이름 위 작은 분류(예: "기본 공격"). 하나라도 있으면 탭을 아이콘·분류·이름 카드로 그린다. */
  kind?: string;
  content: React.ReactNode;
}

interface SkillTabsProps {
  /** 탭 묶음 이름(화면 읽기용), 예: "성혼". */
  label: string;
  items: SkillTabItem[];
  /** 선택된 탭 테두리·바탕 색(선택). 없으면 사이트 기본 색. */
  accent?: string;
}

/**
 * 긴 스킬·성혼 목록을 탭으로 하나씩 보여 준다. "모두 펼치기"로 전체를 한 번에 볼 수 있다.
 * 숨긴 칸도 문서에는 남겨 검색·화면 읽기가 내용을 잃지 않게 한다.
 */
export default function SkillTabs({ label, items, accent }: SkillTabsProps) {
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const cards = items.some(item => item.kind);

  if (items.length <= 1) return <>{items.map(item => <React.Fragment key={item.key}>{item.content}</React.Fragment>)}</>;

  const focusTab = (index: number) => {
    const next = (index + items.length) % items.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); focusTab(active + 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); focusTab(active - 1); }
    else if (event.key === 'Home') { event.preventDefault(); focusTab(0); }
    else if (event.key === 'End') { event.preventDefault(); focusTab(items.length - 1); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {!expanded && (
          <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cards
            // 카드 탭은 좁은 화면에서도 모든 스킬이 한눈에 보이게 줄을 바꿔 깐다.
            ? 'grid min-w-0 flex-1 basis-full grid-cols-2 gap-1.5 sm:grid-cols-3 lg:basis-0 lg:grid-cols-5'
            : 'flex min-w-0 flex-1 gap-1.5 overflow-x-auto scrollbar-hide'}>
            {items.map((item, index) => {
              const selected = index === active;
              return (
                <button
                  key={item.key}
                  ref={node => { tabRefs.current[index] = node; }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${index}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel-${index}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(index)}
                  title={cards ? item.label : undefined}
                  style={selected && accent ? { borderColor: `color-mix(in srgb, ${accent} 55%, transparent)`, backgroundColor: `color-mix(in srgb, ${accent} 12%, transparent)` } : undefined}
                  className={`${cards
                    ? 'flex min-h-14 min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left'
                    : 'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-bold'} border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent ${
                    selected
                      ? `${accent ? '' : 'border-brand-primary/40 bg-brand-primary/15 '}text-white`
                      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {cards ? (
                    <span className="flex min-w-0 flex-col">
                      {item.kind && <span className="text-[11px] font-bold leading-tight text-gray-400">{item.kind}</span>}
                      <span className="truncate text-sm font-bold leading-snug">{item.label}</span>
                    </span>
                  ) : <span className="max-w-[14rem] truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        )}
        <button
          type="button"
          aria-pressed={expanded}
          onClick={() => setExpanded(value => !value)}
          className="ml-auto inline-flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-bold text-gray-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent"
        >
          {expanded ? '탭으로 보기' : `모두 펼치기 (${items.length})`}
        </button>
      </div>

      {items.map((item, index) => (
        <div
          key={item.key}
          id={`${baseId}-panel-${index}`}
          role={expanded ? undefined : 'tabpanel'}
          aria-labelledby={expanded ? undefined : `${baseId}-tab-${index}`}
          hidden={!expanded && index !== active}
          className={expanded && index > 0 ? 'pt-2' : undefined}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
