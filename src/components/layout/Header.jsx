import { Link, useLocation } from 'react-router';
import { Bell, ChevronRight, Menu } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext.jsx';
import { breadcrumbFor, initials } from './navigation.js';
import { Popover, StatusBadge } from '../common/ui.jsx';
import { relativeTime } from '../../utils/format.js';

function Notifications() {
  const { history, app, updateApp } = useAppData();
  const flagged = history.filter((h) => h.overallStatus === 'ISSUE' || h.overallStatus === 'WARNING');
  const seenAt = app.notificationsSeenAt ? new Date(app.notificationsSeenAt).getTime() : 0;
  // Sample checks seeded on first launch never count as new notifications.
  const unread = flagged.filter((h) => !h.sample && new Date(h.createdAt).getTime() > seenAt).length;
  const latest = flagged.slice(0, 5);

  return (
    <Popover
      label="Checks that need attention"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          onClick={() => {
            props.onClick();
            if (unread) updateApp({ notificationsSeenAt: new Date().toISOString() });
          }}
          aria-label={unread ? `Notifications, ${unread} new flagged checks` : 'Notifications'}
          className="relative flex size-11 items-center justify-center rounded-lg text-ink-2 hover:bg-navy-50 hover:text-navy-800"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unread > 0 && (
            <span className="num absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-issue-ink px-1 text-[10px] font-semibold text-white ring-2 ring-surface">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {({ close }) => (
        <div>
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">Needs attention</p>
            <p className="text-xs text-subtle">Latest checks with a warning or issue</p>
          </div>
          {latest.length ? (
            <ul className="max-h-80 overflow-y-auto py-1">
              {latest.map((h) => (
                <li key={h.id}>
                  <Link
                    to={`/history/${h.id}`}
                    onClick={close}
                    className="flex items-start gap-3 px-4 py-2.5 hover:bg-navy-50"
                  >
                    <StatusBadge status={h.overallStatus} size="sm" className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">{h.preview}</span>
                      <span className="num block text-xs text-subtle">
                        {h.id} · {relativeTime(h.createdAt)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-subtle">No flagged checks yet.</p>
          )}
          <div className="border-t border-line p-2">
            <Link to="/history" onClick={close} className="block rounded-lg px-3 py-2.5 text-center text-sm font-medium text-navy-800 hover:bg-navy-50 pointer-coarse:py-3">
              Open check history
            </Link>
          </div>
        </div>
      )}
    </Popover>
  );
}

export function Header({ onOpenMenu }) {
  const { pathname } = useLocation();
  const { app } = useAppData();
  const crumbs = breadcrumbFor(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation"
        className="flex size-11 items-center justify-center rounded-lg text-ink-2 hover:bg-navy-50 lg:hidden"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm">
          <li className="hidden shrink-0 text-subtle sm:block">Compliance Workspace</li>
          {crumbs.map((c, i) => (
            <li key={c.label} className="flex min-w-0 items-center gap-1.5">
              <ChevronRight className={`size-4 shrink-0 text-line-strong ${i === 0 ? 'hidden sm:block' : ''}`} aria-hidden="true" />
              {c.to ? (
                <Link to={c.to} className="truncate text-subtle hover:text-navy-800 hover:underline underline-offset-4">
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className="num truncate font-semibold text-ink">
                  {c.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <Notifications />
      <Link
        to="/settings#profile"
        className="flex items-center gap-2.5 rounded-lg py-1.5 pl-1.5 pr-1.5 hover:bg-navy-50 md:pr-3"
        aria-label={`Profile: ${app.profileName}`}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold text-white">
          {initials(app.profileName)}
        </span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-40 truncate text-sm font-medium text-ink">{app.profileName}</span>
          <span className="block max-w-40 truncate text-xs text-subtle">{app.profileUnit}</span>
        </span>
      </Link>
    </header>
  );
}
