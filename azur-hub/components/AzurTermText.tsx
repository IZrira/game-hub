import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';

/** 수치를 강조한다. */
const NUMBER = '\\d+(?:\\.\\d+)?(?:%|초|개|회|단계|포인트|단|pt)';

interface TooltipState { term: string; text: string; rect: DOMRect; pinned: boolean }
interface TermContextValue {
  terms: Map<string, string>;
  pattern: RegExp;
  tooltipId: string;
  openTerm: string | null;
  pinnedTerm: string | null;
  show: (term: string, target: HTMLElement, pinned: boolean) => void;
  hide: (force?: boolean) => void;
}

const TermContext = createContext<TermContextValue | null>(null);
/** 강조 글자색(캐릭터 메인 원소 색). 없으면 허브 기본 하늘색을 쓴다. */
export const AzurAccentContext = createContext<string | null>(null);
/** 강조 글자: 강조색이 있으면 그 색, 없으면 기본 class. */
export const useAzurAccentText = (fallbackClass: string) => {
  const color = useContext(AzurAccentContext);
  return color ? { className: '', style: { color } as React.CSSProperties } : { className: fallbackClass, style: undefined };
};
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Notion 「용어」 칸: 한 줄에 `용어: 설명`. */
export const parseAzurTerms = (value: string) => value.split('\n').map(line => line.match(/^(.{1,30}?)\s*:\s+(.+)$/)).filter((match): match is RegExpMatchArray => !!match).map(match => ({ term: match[1].trim(), description: match[2].trim() }));

/** 캐릭터 상세 안의 용어 툴팁(다른 허브와 같은 호버·탭 고정 방식). */
export const AzurTermProvider: React.FC<{ terms: Array<{ term: string; description: string }>; children: React.ReactNode }> = ({ terms, children }) => {
  const tooltipId = useId();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const map = useMemo(() => new Map(terms.filter(entry => entry.term.length > 1).map(entry => [entry.term, entry.description])), [terms]);
  const pattern = useMemo(() => {
    const names = [...map.keys()].sort((a, b) => b.length - a.length).map(escape);
    return new RegExp(`(${[...names, NUMBER].join('|')})`, 'g');
  }, [map]);

  const show = useCallback((term: string, target: HTMLElement, pinned: boolean) => {
    const text = map.get(term);
    if (!text) return;
    setTooltip(current => (current?.pinned && !pinned && current.term !== term ? current : { term, text, rect: target.getBoundingClientRect(), pinned }));
  }, [map]);
  const hide = useCallback((force = false) => setTooltip(current => (current && (force || !current.pinned) ? null : current)), []);

  useEffect(() => {
    if (!tooltip) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && panelRef.current?.contains(event.target as Node)) return;
      if (event.type === 'pointerdown' && (event.target as HTMLElement).closest?.('[data-azur-term]')) return;
      setTooltip(null);
    };
    const reposition = () => setTooltip(current => (current && !current.pinned ? null : current));
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    window.addEventListener('scroll', reposition, { passive: true });
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
      window.removeEventListener('scroll', reposition);
    };
  }, [tooltip]);

  const width = Math.min(420, (typeof window === 'undefined' ? 420 : window.innerWidth) - 32);
  const position = tooltip && (() => {
    const left = Math.max(16, Math.min(window.innerWidth - width - 16, tooltip.rect.left + tooltip.rect.width / 2 - width / 2));
    const below = tooltip.rect.bottom + 8;
    const placeAbove = below + 200 > window.innerHeight && tooltip.rect.top > 240;
    return placeAbove ? { left, bottom: window.innerHeight - tooltip.rect.top + 8 } : { left, top: below };
  })();

  return <TermContext.Provider value={{ terms: map, pattern, tooltipId, openTerm: tooltip?.term ?? null, pinnedTerm: tooltip?.pinned ? tooltip.term : null, show, hide }}>
    {children}
    {tooltip && position && <div
      ref={panelRef}
      id={tooltipId}
      role="tooltip"
      className="fixed z-[1000] rounded-2xl border border-white/15 bg-[light-dark(#e3ebf2,#0f1820)]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      style={{ ...position, width }}
      onMouseLeave={() => hide()}
    >
      <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/10 pb-2">
        <TermTitle term={tooltip.term} />
        {tooltip.pinned && <button type="button" onClick={() => hide(true)} aria-label="용어 설명 닫기" className="grid h-7 w-7 place-items-center rounded-lg bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white"><X size={14} aria-hidden /></button>}
      </div>
      <p className="max-h-[50vh] overflow-y-auto text-base leading-relaxed text-gray-100"><AzurText text={tooltip.text} terms={false} /></p>
    </div>}
  </TermContext.Provider>;
};

const TermTitle: React.FC<{ term: string }> = ({ term }) => {
  const accent = useAzurAccentText('text-sky-300');
  return <span className={`text-base font-bold ${accent.className}`} style={accent.style}>{term}</span>;
};

const Term: React.FC<{ term: string }> = ({ term }) => {
  const context = useContext(TermContext)!;
  const open = context.openTerm === term;
  return <button
    type="button"
    data-azur-term
    aria-describedby={open ? context.tooltipId : undefined}
    aria-expanded={open}
    className="cursor-help rounded-sm border-b border-dashed border-sky-300/70 font-semibold text-white outline-offset-2 hover:border-sky-200 hover:text-sky-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
    onMouseEnter={event => context.show(term, event.currentTarget, false)}
    onMouseLeave={() => context.hide()}
    onFocus={event => context.show(term, event.currentTarget, false)}
    onBlur={() => context.hide()}
    onClick={event => (context.pinnedTerm === term ? context.hide(true) : context.show(term, event.currentTarget, true))}
  >{term}</button>;
};

/** 본문 문자열: 수치는 강조색, 용어는 툴팁 버튼으로 바꾼다. */
export const AzurText: React.FC<{ text: string; terms?: boolean }> = ({ text, terms = true }) => {
  const context = useContext(TermContext);
  const accent = useAzurAccentText('text-sky-300');
  const pattern = terms && context ? context.pattern : new RegExp(`(${NUMBER})`, 'g');
  return <>{text.split(pattern).map((part, index) => {
    if (index % 2 === 0) return part;
    if (terms && context?.terms.has(part)) return <Term key={index} term={part} />;
    return <span key={index} className={`font-bold tabular-nums ${accent.className}`} style={accent.style}>{part}</span>;
  })}</>;
};
