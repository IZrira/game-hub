import React from 'react';
import { useLocation } from 'react-router';
import { getInitialPrerender } from '../utils/initialPrerender';

/**
 * While the first page of a visit is still loading, show the server's prerendered copy of
 * that page instead of an empty loading state. Falls back to `children` on later navigations
 * or when the server sent no copy for this route.
 */
const InitialPrerenderFallback: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const prerendered = getInitialPrerender(pathname);
  if (!prerendered) return <>{children}</>;
  return <div className="prerender-shell" style={{ visibility: 'visible', animation: 'none', minHeight: '70vh' }} aria-busy="true">
    <div className="prerender-main" dangerouslySetInnerHTML={{ __html: prerendered }} />
  </div>;
};

export default InitialPrerenderFallback;
