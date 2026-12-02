import React, { useId, useRef, useState } from 'react';

export interface SkillTabItem {
  key: string;
  /** 탭 글자(짧게). */
  label: string;
  /** 탭 글자 앞 작은 아이콘(선택). */
  icon?: React.ReactNode;
  content: React.ReactNode;
}

interface SkillTabsProps {
  /** 탭 묶음 이름(화면 읽기용), 예: "성혼". */
  label: string;
  items: SkillTabItem[];
}

/**
 * 긴 스킬·성혼 목록을 탭으로 하나씩 보여 준다. "모두 펼치기"로 전체를 한 번에 볼 수 있다.
 * 숨긴 칸도 문서에는 남겨 검색·화면 읽기가 내용을 잃지 않게 한다.
 */
export default function SkillTabs({ label, items }: SkillTabsProps) {
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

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
          <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto scrollbar-hide">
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
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent ${
                    selected
                      ? 'border-brand-primary/40 bg-brand-primary/15 text-brand-accent'
                      : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="max-w-[14rem] truncate">{item.label}</span>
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
