import React, { useLayoutEffect, useRef, useState } from 'react';

/**
 * 성혼(HSR)·공명 체인(명조)·각성(이환) 공용 카드(2026-12-02 사용자 요청: HSR 성혼 카드 모양으로 통일).
 * 왼쪽: 원형 아이콘 + 단계 배지(E01·R1·각성 1) + 이름. 오른쪽: 효과 설명(모든 허브 같은 글자 크기).
 */
export interface ChainCardProps {
  /** 0부터. 왼쪽 위 큰 번호(01~06)에 쓴다. */
  index: number;
  iconSrc?: string;
  /** 흰색 단색 아이콘이면 true(흰 배경에서 어두운 바탕을 깐다). */
  glyphIcon?: boolean;
  /** 아이콘 확대 등 추가 클래스(HSR 성혼 그림은 조금 크게 보인다). */
  iconClassName?: string;
  badge: string;
  name: string;
  children: React.ReactNode;
}

/** 이름이 칸보다 길면 잘리지 않게 글자를 줄여 한 줄에 맞춘다. */
export const ChainName: React.FC<{ children: string }> = ({ children }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const heading = ref.current;
    if (!heading) return;
    const fit = () => {
      heading.style.fontSize = '18px';
      const text = heading.firstElementChild as HTMLElement | null;
      if (text && heading.clientWidth > 0 && text.offsetWidth > heading.clientWidth) {
        heading.style.fontSize = `${18 * heading.clientWidth / text.offsetWidth}px`;
      }
    };
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(heading);
    let active = true;
    void document.fonts?.ready.then(() => { if (active) fit(); });
    return () => { active = false; observer?.disconnect(); };
  }, [children]);
  return <h3 ref={ref} className="text-lg font-black text-white leading-tight whitespace-nowrap"><span className="inline-block">{children}</span></h3>;
};

const ChainCard: React.FC<ChainCardProps> = ({ index, iconSrc, glyphIcon = false, iconClassName = '', badge, name, children }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className="group flex flex-col md:flex-row glass-card rounded-3xl border border-white/5 hover:bg-white/[0.04] shadow-xl overflow-hidden transition duration-300">
      <div className="py-6 px-3 sm:px-6 md:w-[360px] shrink-0 flex flex-col items-center justify-center gap-4 relative overflow-hidden border-b md:border-b-0 md:border-r border-white/5 bg-black/20">
        <span className="absolute top-0 right-0 text-[100px] font-black text-white/[0.02] leading-none -mr-4 -mt-4 select-none" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <div className="relative w-24 h-24 z-10">
          {/* 흰색 단색 아이콘은 흰 배경에서도 보이게 원 전체를 어둡게 칠한다(어두운 배경에서는 그대로). */}
          <div className={`relative w-full h-full rounded-full border border-white/10 flex items-center justify-center p-3 group-hover:border-brand-primary/50 overflow-hidden transition duration-500 ${glyphIcon ? 'bg-[light-dark(#2a2a32,transparent)]' : ''}`}>
            {iconSrc && !failed
              ? <img src={iconSrc} className={`w-full h-full object-contain ${iconClassName}`} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
              : <span className="text-2xl font-black text-gray-400" aria-hidden="true">{index + 1}</span>}
          </div>
        </div>
        <div className="text-center z-10 relative w-full sm:px-2">
          <span className="inline-block text-xs font-black text-white px-2.5 py-0.5 rounded-lg bg-brand-primary/10 border border-brand-primary/20 mb-1.5">{badge}</span>
          <ChainName>{name}</ChainName>
        </div>
      </div>
      <div className="p-6 md:p-8 flex items-center flex-1 min-w-0 bg-black/10">
        <div className="w-full text-base md:text-lg text-gray-300 leading-relaxed font-medium whitespace-pre-line break-keep">{children}</div>
      </div>
    </div>
  );
};

export default ChainCard;
