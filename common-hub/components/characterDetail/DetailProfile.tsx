import React from 'react';
import { Link } from 'react-router';
import { BookOpen } from 'lucide-react';
import { adaptiveTextColor, textOn } from '../../utils/colorContrast';

/* 다섯 허브 상세 화면이 같은 모양으로 쓰는 히어로 오른쪽 머리말과 ① 프로필 칸. */

export interface DetailBadge {
  label: string;
  value: React.ReactNode;
  /** 게임 강조색으로 값을 칠한다(속성처럼 대표 분류 하나). */
  accent?: boolean;
}

export interface DetailHeadingProps {
  accent: string;
  /** 예: "명조 캐릭터" */
  label: string;
  name: string;
  /** 이름 아래 한 줄(다른 표기 등). */
  subtitle?: React.ReactNode;
  badges: DetailBadge[];
  guide?: { to: string; label: string };
  /** 오른쪽 위 공유·이미지 저장 버튼. */
  actions?: React.ReactNode;
  /** 성별·스킨·AS 토글 같은 화면 전환 조작. */
  controls?: React.ReactNode;
  /** 알림·안내 문구. */
  children?: React.ReactNode;
}

export const DetailHeading: React.FC<DetailHeadingProps> = ({ accent, label, name, subtitle, badges, guide, actions, controls, children }) => (
  <>
    <div className="flex items-start gap-3">
      <p className="text-sm text-gray-400">{label}</p>
      {actions && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
    <h1 className="mt-1 text-4xl font-black leading-tight tracking-tight text-white md:text-5xl">{name}</h1>
    {subtitle && <p className="mt-1 text-base text-gray-400">{subtitle}</p>}
    {badges.length > 0 && (
      <ul className="mt-4 flex flex-wrap gap-2">
        {badges.map((badge) => (
          <li key={badge.label} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm">
            <span className="text-gray-400">{badge.label}</span>
            <span className="inline-flex items-center gap-1 font-semibold text-white" style={badge.accent ? { color: adaptiveTextColor(accent) } : undefined}>{badge.value}</span>
          </li>
        ))}
      </ul>
    )}
    {guide && (
      <Link
        to={guide.to}
        className="mt-4 inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition hover:brightness-110"
        style={{ backgroundColor: accent, color: textOn(accent) }}
      >
        <BookOpen size={16} aria-hidden="true" /> {guide.label}
      </Link>
    )}
    {controls && <div className="relative z-20 mt-4 flex flex-wrap items-center gap-3">{controls}</div>}
    {children}
  </>
);

export interface DetailProfileProps {
  /** 짧은 정보 카드(소속·출시 버전 등). */
  facts: Array<{ label: string; value: React.ReactNode }>;
  /** 전투 포지션·전투 역할처럼 이름(칩)과 설명이 있는 묶음. */
  tags?: { title: string; items: Array<{ name: string; text?: React.ReactNode; icon?: React.ReactNode }> };
  intro?: React.ReactNode;
  /** 성우·언어별 표기처럼 "구분: 값" 목록. 빈 목록은 그리지 않는다. */
  lists?: Array<{ title: string; items: Array<{ label: string; value: React.ReactNode }> }>;
}

export const DetailProfile: React.FC<DetailProfileProps> = ({ facts, tags, intro, lists = [] }) => {
  const shownLists = lists.filter((list) => list.items.length > 0);
  return (
    <div className="space-y-4">
      {facts.length > 0 && (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="min-w-0 rounded-xl border border-white/10 bg-brand-dark px-3 py-2.5">
              <dt className="text-xs font-semibold text-gray-400">{fact.label}</dt>
              <dd className="mt-0.5 break-keep text-base font-semibold text-white">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {tags && tags.items.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-gray-400">{tags.title}</h3>
          <ul className="mt-2 space-y-2">
            {tags.items.map((item) => (
              <li key={item.name} className="flex gap-3 rounded-xl border border-white/10 bg-brand-dark px-3 py-2.5">
                {item.icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center">{item.icon}</span>}
                <div className="min-w-0">
                  <p className="text-base font-bold text-white">{item.name}</p>
                  {item.text && <p className="mt-0.5 text-base leading-relaxed text-gray-300">{item.text}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {intro && <div className="max-w-[72ch] whitespace-pre-line text-base leading-relaxed text-gray-300">{intro}</div>}

      {shownLists.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {shownLists.map((list) => (
            <div key={list.title} className="rounded-xl border border-white/10 bg-brand-dark px-3 py-2.5">
              <h3 className="text-xs font-semibold text-gray-400">{list.title}</h3>
              <dl className="mt-1.5 space-y-1">
                {list.items.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="flex gap-3 text-base">
                    <dt className="w-10 shrink-0 text-sm font-semibold text-gray-400">{item.label}</dt>
                    <dd className="min-w-0 text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/** "🇰🇷 박리나 / 🇺🇸 커스티 라이더" 또는 "한국어: 아비" 같은 원문을 구분·값 목록으로 바꾼다. */
export function splitLabeledList(text: string | undefined, fallbackLabels: string[] = ['KR', 'EN', 'CN', 'JP']): Array<{ label: string; value: string }> {
  if (!text) return [];
  const FLAGS: Record<string, string> = { '🇰🇷': 'KR', '🇺🇸': 'EN', '🇬🇧': 'EN', '🇨🇳': 'CN', '🇯🇵': 'JP' };
  return text
    .split(/[\n/]+/)
    .map((part) => part.replace(/\*\*|<\/?b>/g, '').trim())
    .filter(Boolean)
    .map((part, index) => {
      const flag = Object.keys(FLAGS).find((key) => part.startsWith(key));
      if (flag) return { label: FLAGS[flag], value: part.slice(flag.length).trim() };
      const colon = part.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
      if (colon) return { label: colon[1].trim(), value: colon[2].trim() };
      return { label: fallbackLabels[index] || '', value: part };
    });
}
