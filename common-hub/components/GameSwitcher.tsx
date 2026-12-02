import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ARCHIVE_DATA } from '../data/archive';

/** 지금 보고 있는 게임(주소의 /gallery/:gameId). 허브 밖이면 null. */
export function currentGameId(pathname: string): string | null {
  const match = pathname.match(/^\/gallery\/([^/?#]+)/);
  return match && ARCHIVE_DATA.games.some(game => game.id === match[1]) ? match[1] : null;
}

/** 헤더의 게임 전환. 홈을 거치지 않고 다른 게임 허브로 바로 간다. */
export default function GameSwitcher() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const activeId = currentGameId(pathname);
  const active = ARCHIVE_DATA.games.find(game => game.id === activeId);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(value => !value)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-black text-gray-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
      >
        <span className="max-w-[9rem] truncate">{active ? t(active.title) : t('게임 선택')}</span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul id={listId} aria-label={t('게임 허브')} className="absolute left-0 top-full z-[60] mt-2 w-56 rounded-xl border border-white/10 bg-brand-dark p-1.5 shadow-lg shadow-black/40">
          {ARCHIVE_DATA.games.map(game => (
            <li key={game.id}>
              <Link
                to={`/gallery/${game.id}`}
                aria-current={game.id === activeId ? 'page' : undefined}
                className={`flex min-h-10 items-center rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-accent ${
                  game.id === activeId ? 'bg-brand-primary/15 text-brand-accent' : 'text-gray-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {t(game.title)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
