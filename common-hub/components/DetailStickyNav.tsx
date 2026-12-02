import React, { useState, useEffect, useRef } from 'react';
import { adaptiveTextColor } from '../utils/colorContrast';

export interface StickyNavTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** variant="numbered"에서 칸 번호. */
  num?: number;
}

interface DetailStickyNavProps {
  tabs: StickyNavTab[];
  activeColor?: string;
  className?: string;
  /** pills: 기존 둥근 알약 탭. numbered: 공용 상세 화면의 번호형 탭. */
  variant?: 'pills' | 'numbered';
}

export const DetailStickyNav: React.FC<DetailStickyNavProps> = ({
  tabs,
  activeColor = '#7E30E1',
  className = '',
  variant = 'pills'
}) => {
  const [activeTab, setActiveTab] = useState<string>(tabs[0]?.id || '');
  const navRef = useRef<HTMLDivElement>(null);
  const isClickScrolling = useRef(false);
  const activeId = useRef(activeTab);

  // Distance from the viewport top to the bottom of the stuck tab bar
  // (site navbar + optional sticky page header + this bar).
  const stuckOffset = () => {
    const nav = navRef.current;
    const top = nav ? parseFloat(getComputedStyle(nav).top) : NaN;
    // Without layout (tests, very old engines) fall back to the usual stacked height.
    return nav && Number.isFinite(top) && nav.offsetHeight ? top + nav.offsetHeight : 156;
  };

  useEffect(() => {
    if (tabs.length === 0) return;

    let positions: { id: string; top: number }[] = [];
    let offset = stuckOffset();
    const canObserveResize = typeof ResizeObserver !== 'undefined';
    const measurePositions = () => tabs.flatMap((tab, index) => {
      const el = document.getElementById(tab.id);
      if (!el) return [];
      // 스크롤을 따라오는 오른쪽 열의 칸은 늘 화면 위에 있으므로, 옆 본문을 다 읽은 뒤에만 현재 칸으로 본다.
      const side = el.closest<HTMLElement>('[data-detail-side]');
      if (side?.parentElement) {
        const end = side.parentElement.getBoundingClientRect().bottom + window.scrollY - window.innerHeight / 2;
        return [{ id: tab.id, top: end + index }];
      }
      return [{ id: tab.id, top: el.getBoundingClientRect().top + window.scrollY }];
    });
    const handleScroll = () => {
      if (isClickScrolling.current) return;
      // Preserve navigation correctness in older browsers without ResizeObserver.
      if (!canObserveResize) positions = measurePositions();

      const scrollPos = window.scrollY + offset + 24;
      let currentId = tabs[0].id;

      for (const position of positions) {
        if (scrollPos >= position.top) currentId = position.id;
      }

      if (activeId.current !== currentId) {
        activeId.current = currentId;
        setActiveTab(currentId);
      }
    };

    // Measure only when layout changes, never on the continuous scroll path.
    const refreshPositions = () => {
      positions = measurePositions();
      offset = stuckOffset();
      handleScroll();
    };
    const observer = canObserveResize ? new ResizeObserver(refreshPositions) : null;
    observer?.observe(document.body);
    for (const tab of tabs) {
      const section = document.getElementById(tab.id);
      if (section) observer?.observe(section);
    }
    window.addEventListener('resize', refreshPositions, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    refreshPositions();

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', refreshPositions);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [tabs]);

  const scrollToSection = (id: string) => {
    isClickScrolling.current = true;
    activeId.current = id;
    setActiveTab(id);

    const el = document.getElementById(id);
    if (el) {
      const topOffset = stuckOffset() + 16;
      const elPosition = el.getBoundingClientRect().top + window.scrollY;
      const offsetPosition = elPosition - topOffset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }

    setTimeout(() => {
      isClickScrolling.current = false;
    }, 800);
  };

  if (tabs.length === 0) return null;

  if (variant === 'numbered') {
    return (
      <div
        ref={navRef}
        data-detail-nav
        style={{ top: 'calc(4rem + var(--rira-page-header-height, 0px))' }}
        className={`sticky z-30 -mx-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 py-2 backdrop-blur-xl bg-surface-sunken/90 border-b border-white/10 ${className}`}
      >
        <div
          className="max-w-[1600px] mx-auto flex gap-2 overflow-x-auto scrollbar-none lg:grid lg:overflow-visible"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`shrink-0 rounded-xl border px-3 py-2 text-sm text-left transition select-none ${
                  isActive ? 'text-white' : 'border-white/10 bg-brand-dark text-gray-200 hover:border-white/30'
                }`}
                style={isActive ? { borderColor: activeColor, backgroundColor: `color-mix(in srgb, ${activeColor} 18%, var(--color-brand-dark))` } : undefined}
              >
                {tab.num != null && <><span className="text-xs font-bold tabular-nums" style={{ color: adaptiveTextColor(activeColor) }}>{tab.num}</span>{' '}</>}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={navRef}
      style={{ top: 'calc(4rem + var(--rira-page-header-height, 0px))' }}
      className={`sticky z-30 -mx-4 sm:-mx-6 md:-mx-8 px-4 sm:px-6 md:px-8 py-2.5 backdrop-blur-xl bg-black/60 border-b border-white/5 transition duration-300 ${className}`}
    >
      <div className="max-w-[1600px] mx-auto flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none py-1">
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => scrollToSection(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold transition shrink-0 select-none ${
                isActive
                  ? 'text-black shadow-lg scale-105'
                  : 'text-gray-400 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/5'
              }`}
              style={isActive ? { backgroundColor: activeColor } : {}}
            >
              {tab.icon && <span className="opacity-80">{tab.icon}</span>}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DetailStickyNav;
