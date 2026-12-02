import React from 'react';
import StatRow from '../StatRow';
import { adaptiveTextColor, textOn } from '../../utils/colorContrast';

export interface LevelStatsProps {
  accent: string;
  /** 데이터가 있는 레벨만(오름차순). 하나뿐이면 슬라이더 없이 그 레벨 기준이라고 적고, 비어 있으면(레벨 구분 없는 게임) 레벨 줄을 그리지 않는다. */
  levels: number[];
  index: number;
  onIndexChange: (index: number) => void;
  rows: Array<{ label: string; value: string | number; icon?: React.ReactNode }>;
  /** 레벨이 없는 보조 수치(속도·치명 확률 등). */
  extra?: Array<{ label: string; value: string | number; icon?: React.ReactNode }>;
}

/** ② 능력치 칸: 왼쪽 위 레벨 조절 + 넓은 화면에서 나란히 놓이는 기초 수치. */
const LevelStats: React.FC<LevelStatsProps> = ({ accent, levels, index, onIndexChange, rows, extra = [] }) => {
  const level = levels[Math.min(index, levels.length - 1)];
  return (
    <div className="rounded-2xl border border-white/10 bg-brand-dark p-5">
      {levels.length > 0 && <div data-level-header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/5 pb-4">
        <span className="rounded-md px-2 py-0.5 text-sm font-black tabular-nums" style={{ backgroundColor: accent, color: textOn(accent) }}>Lv.{level}</span>
        {levels.length > 1 ? (
          <div className="flex min-w-[12rem] max-w-sm flex-1 items-center gap-3">
            <span className="text-xs font-bold tabular-nums text-gray-400">{levels[0]}</span>
            <input
              type="range"
              min={0}
              max={levels.length - 1}
              value={Math.min(index, levels.length - 1)}
              onChange={(event) => onIndexChange(parseInt(event.target.value, 10))}
              aria-label="레벨"
              className="range-slider w-full"
              style={{ color: adaptiveTextColor(accent) }}
            />
            <span className="text-xs font-bold tabular-nums text-gray-400">{levels[levels.length - 1]}</span>
          </div>
        ) : (
          <span className="text-sm text-gray-400">Lv.{level} 기준</span>
        )}
      </div>}
      <div className="grid gap-x-8 md:grid-cols-3">
        {[...rows, ...extra].map((row) => <StatRow key={row.label} label={row.label} value={row.value} color={accent} icon={row.icon} />)}
      </div>
    </div>
  );
};

export default LevelStats;
