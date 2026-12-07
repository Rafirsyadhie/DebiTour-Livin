import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { SidebarContent } from './Sidebar.jsx';
import { Header } from './Header.jsx';
import { breadcrumbFor } from './navigation.js';
import { useAppData } from '../../context/AppDataContext.jsx';
import { useLocalStorage } from '../../hooks/useLocalStorage.js';

function PageLoading() {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted">
      <LoaderCircle className="size-5 animate-spin text-navy-800" aria-hidden="true" />
      Loading page…
    </div>
  );
}

export function AppLayout() {
  const [collapsed, setCollapsed] = useLocalStorage('mcc:sidebar-collapsed', false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { storageError } = useAppData();
  const { pathname, hash } = useLocation();

  // Close the mobile drawer and move to the top on navigation.
  useEffect(() => {
    setDrawerOpen(false);
    if (!hash) window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  // Name the browser tab after the current page.
  useEffect(() => {
    const trail = breadcrumbFor(pathname);
    const page = pathname === '/' ? null : trail[trail.length - 1].label;
    document.title = page ? `${page} · Marketing Compliance Checker` : 'Marketing Compliance Checker';
  }, [pathname]);

  // Scroll to an in-page anchor such as /settings#profile once the page renders.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [pathname, hash]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-800 focus:shadow-lg"
      >
        Skip to content
      </a>

      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 ease-[var(--ease-out-strong)] lg:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <SidebarContent collapsed={collapsed} onToggleCollapse={() => setCollapsed(!collapsed)} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 animate-fade-in bg-navy-950/45" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-[min(18rem,85vw)] animate-slide-in">
            <SidebarContent mobile onClose={() => setDrawerOpen(false)} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className={`flex min-h-dvh flex-col transition-[padding] duration-200 ease-[var(--ease-out-strong)] ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <Header onOpenMenu={() => setDrawerOpen(true)} />
        {storageError && (
          <div role="alert" className="flex items-start gap-2 border-b border-warn-line bg-warn-bg px-4 py-2.5 text-sm text-warn-ink sm:px-6">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Browser storage is full or blocked, so recent changes may not be saved. Clear old check history in Settings.
          </div>
        )}
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="border-t border-line px-4 py-4 text-xs text-muted sm:px-6 lg:px-8">
          Marketing Compliance Checker · rule-based screening runs entirely in this browser. Results are an initial aid and still require human review.
        </footer>
      </div>
    </div>
  );
}
