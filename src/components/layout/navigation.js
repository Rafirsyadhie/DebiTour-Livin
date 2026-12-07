import { History, LayoutDashboard, ListChecks, ScanText, Settings, SlidersHorizontal } from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/checker', label: 'Content Checker', icon: ScanText },
  { to: '/rules', label: 'Rule Management', icon: ListChecks },
  { to: '/detection', label: 'Detection Settings', icon: SlidersHorizontal },
  { to: '/history', label: 'Check History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** Breadcrumb trail for the current path. */
export function breadcrumbFor(pathname) {
  if (pathname.startsWith('/history/')) {
    return [
      { label: 'Check History', to: '/history' },
      { label: decodeURIComponent(pathname.split('/')[2] || '') },
    ];
  }
  const item = NAV_ITEMS.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));
  return [{ label: item ? item.label : 'Page not found' }];
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
