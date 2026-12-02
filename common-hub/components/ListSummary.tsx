import React from 'react';
import { Link } from 'react-router';

interface ListSummaryProps {
  shown: number;
  total: number;
  unit: string;
  /** 용어 사전처럼 이 목록을 읽는 데 도움이 되는 페이지. */
  help?: { label: string; to: string };
  /** 결과가 0개일 때 검색어와 필터를 모두 푸는 동작. */
  onReset?: () => void;
}

/** 목록 제목 아래 한 줄 안내: 몇 개 중 몇 개가 보이는지와 필터 쓰는 법. 결과가 바뀌면 화면 읽기에도 알린다. */
export default function ListSummary({ shown, total, unit, help, onReset }: ListSummaryProps) {
  const filtered = shown !== total;
  if (shown === 0 && total > 0) {
    return (
      <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-gray-300">
        <span>조건에 맞는 항목이 없습니다. 검색어를 지우거나 다른 칩을 골라 보세요.</span>
        {onReset && (
          <button type="button" onClick={onReset} className="inline-flex min-h-9 items-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent">
            검색 조건 초기화
          </button>
        )}
      </div>
    );
  }
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400">
      <span role="status" aria-live="polite">
        {filtered ? <>전체 {total}{unit} 중 <strong className="font-bold text-white tabular-nums">{shown}{unit}</strong> 표시</> : <>전체 <strong className="font-bold text-white tabular-nums">{total}{unit}</strong></>}
      </span>
      <span>칩을 눌러 좁히고, 전체를 누르면 조건이 풀립니다.</span>
      {help && <Link to={help.to} className="inline-flex min-h-6 items-center font-bold text-brand-primary-text underline-offset-4 hover:underline">{help.label}</Link>}
    </p>
  );
}
