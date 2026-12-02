import React from 'react';

interface FilterChipsProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  formatOption?: (value: string) => string;
  /** "전체"에 해당하는 첫 칩의 글자. 정렬처럼 "기본순"을 쓸 때 바꾼다. */
  allLabel?: string;
  /** 선택지별 항목 수. 주면 칩 옆에 숫자를 붙인다. */
  counts?: Record<string, number>;
  /** "전체" 칩 옆에 붙일 전체 항목 수. */
  total?: number;
  /** 칩 안에 아이콘 등을 함께 그릴 때 쓴다. 없으면 formatOption 글자만 쓴다. */
  renderOption?: (value: string) => React.ReactNode;
}

/** 항목 목록을 한 값 기준으로 세어 칩 개수로 쓴다. */
export function countBy<T>(items: readonly T[], getValue: (item: T) => unknown): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = getValue(item);
    if (key === undefined || key === null || key === '') continue;
    counts[String(key)] = (counts[String(key)] || 0) + 1;
  }
  return counts;
}

/**
 * 목록 화면 공용 필터. 드롭다운 대신 선택지를 모두 펼친 칩 한 줄로 보여 준다.
 * 좁은 화면에서는 줄이 넘치면 가로로 밀어 본다.
 */
export default function FilterChips({ label, value, onChange, options, formatOption, allLabel = '전체', counts, total, renderOption }: FilterChipsProps) {
  const chip = (optionValue: string, text: React.ReactNode, count?: number) => {
    const active = value === optionValue;
    return (
      <button
        key={optionValue}
        type="button"
        aria-pressed={active}
        onClick={() => onChange(optionValue)}
        className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent ${
          active
            ? 'border-brand-primary/40 bg-brand-primary/15 text-brand-accent'
            : 'border-white/10 bg-white/[0.03] text-gray-300 hover:border-white/25 hover:text-white'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">{text}</span>
        {count !== undefined && <span className={`tabular-nums ${active ? 'text-brand-accent/80' : 'text-gray-400'}`}>{count}</span>}
      </button>
    );
  };

  return (
    <div role="group" aria-label={label} className="flex min-w-0 items-center gap-3">
      <span className="w-16 shrink-0 text-xs font-bold text-gray-400 sm:w-20">{label}</span>
      <div className="flex min-w-0 gap-1.5 overflow-x-auto scrollbar-hide sm:flex-wrap sm:overflow-visible">
        {chip('전체', allLabel, total)}
        {options.map(option => chip(option, renderOption ? renderOption(option) : formatOption ? formatOption(option) : option, counts ? counts[option] ?? 0 : undefined))}
      </div>
    </div>
  );
}
