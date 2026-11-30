import React, { Suspense, lazy, useState, useEffect, useRef, useCallback } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { Search } from 'lucide-react';
import { useLocation } from 'react-router';

const SearchModal = lazy(() => import('./SearchModal'));

const SearchLoadingFallback = () => {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  return (
  <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="통합 검색 불러오는 중">
    <div className="flex flex-col items-center gap-4">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-brand-primary" />
      <span className="text-xs font-black uppercase tracking-[0.28em] text-gray-400">검색 데이터 불러오는 중</span>
    </div>
  </div>
  );
};

interface GlobalSearchProps {
  className?: string;
  showText?: boolean;
}

export default function GlobalSearch({ className = '', showText = true }: GlobalSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const openRef = useRef(false);
  const openSearch = useCallback(() => {
    if (!openRef.current) {
      returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      openRef.current = true;
      setIsOpen(true);
    }
  }, []);
  const closeSearch = useCallback(() => {
    openRef.current = false;
    setIsOpen(false);
  }, []);
  useEffect(() => {
    if (isOpen) return;
    const target = returnFocusRef.current;
    if (target) {
      const isVisible = (element: HTMLElement) => {
        for (let node: HTMLElement | null = element; node; node = node.parentElement) {
          if (node.hidden || getComputedStyle(node).display === 'none' || getComputedStyle(node).visibility === 'hidden') return false;
        }
        return true;
      };
      const fallback = Array.from(document.querySelectorAll<HTMLElement>('[data-global-search-trigger]')).find(isVisible);
      (target.isConnected && target !== document.body && isVisible(target) ? target : fallback || buttonRef.current)?.focus();
      returnFocusRef.current = null;
    }
  }, [isOpen]);
  const location = useLocation();

  // 단축키 (Cmd+K 또는 Ctrl+K) 및 커스텀 이벤트 감지
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
      if (e.key === 'Escape') closeSearch();
    };

    const handleCustomOpen = () => {
      openSearch();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-global-search', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-global-search', handleCustomOpen);
    };
  }, [openSearch, closeSearch]);

  // URL을 바탕으로 active gameId 유추
  const getGameIdFromPath = (pathname: string): 'all' | 'hsr' | 'ww' | 'nte' | 'aniimo' | 'azur' => {
    if (pathname.includes('/aniimo')) return 'aniimo';
    if (pathname.includes('/gallery/azur')) return 'azur';
    if (pathname.includes('/ww')) return 'ww';
    if (pathname.includes('/nte')) return 'nte';
    if (pathname.includes('/hsr')) return 'hsr';
    return 'all';
  };

  const activeGameId = getGameIdFromPath(location.pathname);

  return (
    <>
      <button
        ref={buttonRef}
        data-global-search-trigger
        type="button"
        onClick={openSearch}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex h-9 items-center gap-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white transition text-xs font-bold group cursor-pointer ${className}`}
        title="통합 아카이브 검색 (⌘K / Ctrl+K)"
        aria-label="통합 아카이브 검색"
      >
        <Search size={15} className="text-brand-primary-text group-hover:scale-110 transition-transform shrink-0" />
        {showText && (
          <span className="hidden lg:inline text-[11px] font-bold text-gray-400 group-hover:text-gray-200">
            통합 검색
          </span>
        )}
        <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-gray-400 bg-white/10 rounded border border-white/5">
          ⌘K
        </kbd>
      </button>

      {/* 인텔리전스 검색 모달 */}
      {isOpen && (
        <Suspense fallback={<SearchLoadingFallback />}>
          <SearchModal
            isOpen
            onClose={closeSearch}
            gameId={activeGameId}
          />
        </Suspense>
      )}
    </>
  );
}
