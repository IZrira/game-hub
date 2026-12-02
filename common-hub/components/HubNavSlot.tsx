import React, { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * 허브 메뉴를 경로 줄(PageHeader) 안 한 줄로 합치기 위한 자리.
 * PageHeader가 자리를 만들고, 허브 메뉴는 자리가 있으면 그 안에, 없으면 원래 위치에 그린다.
 */
interface HubNavSlotValue {
  slot: HTMLElement | null;
  setSlot: (node: HTMLElement | null) => void;
  navCount: number;
  setNavCount: React.Dispatch<React.SetStateAction<number>>;
}

const HubNavSlotContext = createContext<HubNavSlotValue | null>(null);

export const HubNavSlotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [navCount, setNavCount] = useState(0);
  const value = useMemo(() => ({ slot, setSlot, navCount, setNavCount }), [slot, navCount]);
  return <HubNavSlotContext.Provider value={value}>{children}</HubNavSlotContext.Provider>;
};

/** PageHeader용: 메뉴 자리 ref와, 지금 허브 메뉴가 들어와 있는지 여부. */
export function useHubNavSlotHost() {
  const context = useContext(HubNavSlotContext);
  return { setSlot: context?.setSlot, hasNav: (context?.navCount ?? 0) > 0 };
}

/** 허브 메뉴용: 자리가 있으면 그 안에 그리고 inBar=true, 없으면 제자리에 그린다. */
export function useHubNavPortal() {
  const context = useContext(HubNavSlotContext);
  const setNavCount = context?.setNavCount;
  useLayoutEffect(() => {
    if (!setNavCount) return undefined;
    setNavCount(count => count + 1);
    return () => setNavCount(count => count - 1);
  }, [setNavCount]);
  const slot = context?.slot ?? null;
  return {
    inBar: Boolean(slot),
    render: (node: React.ReactElement) => (slot ? createPortal(node, slot) : node),
  };
}
