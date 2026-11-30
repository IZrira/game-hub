// The server sends each page with a prerendered copy of its content inside #root.
// React replaces #root on start, so we keep that copy and show it while the first
// route is still loading instead of an empty loading screen (crawlers and slow
// connections would otherwise see only "Loading").

let initialPath = '';
let initialHtml = '';

const normalizePath = (value: string) => {
  let path = value;
  try { path = decodeURI(value); } catch { /* keep as is */ }
  path = path.normalize('NFC');
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
};

/** Call once before React renders into #root. */
export const captureInitialPrerender = () => {
  if (typeof document === 'undefined') return;
  // Only trust a copy that the build marked for this route; other routes get the home copy.
  const marked = document.querySelector<HTMLMetaElement>('meta[name="rira-prerender-path"]')?.content;
  if (!marked || normalizePath(marked) !== normalizePath(window.location.pathname)) return;
  const main = document.getElementById('root')?.querySelector('main');
  if (!main || !main.textContent?.trim()) return;
  initialPath = normalizePath(window.location.pathname);
  initialHtml = main.innerHTML;
};

/** Prerendered content for this path, or '' when none was captured for it. */
export const getInitialPrerender = (pathname: string) => (initialHtml && normalizePath(pathname) === initialPath ? initialHtml : '');
