import { NavLink } from 'react-router';
import { ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { NAV_ITEMS, initials } from './navigation.js';
import { useAppData } from '../../context/AppDataContext.jsx';

/** Internal placeholder mark (not an official brand asset): a check above a yellow bar. */
export function AppMark({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#fff" />
      <path d="M9 16.5l4.5 4.5L23 11.5" fill="none" stroke="#003D79" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="24.5" width="16" height="2.5" rx="1.25" fill="#FFB700" />
    </svg>
  );
}

function NavItem({ item, collapsed, onNavigate }) {
  const Icon = item.icon;
  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `group relative flex h-11 items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-150 ${
            collapsed ? 'justify-center px-0' : 'px-3'
          } ${isActive ? 'bg-white/12 text-white' : 'text-white/75 hover:bg-white/6 hover:text-white'}`
        }
      >
        {({ isActive }) => (
          <>
            {/* Active marker: the brand yellow, used here as a state signal. */}
            <span
              className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gold-500 transition-opacity duration-150 ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />
            <Icon className={`size-[19px] shrink-0 ${isActive ? 'text-gold-500' : ''}`} aria-hidden="true" />
            <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
          </>
        )}
      </NavLink>
    </li>
  );
}

export function SidebarContent({ collapsed = false, onToggleCollapse, onNavigate, onClose, mobile = false }) {
  const { app } = useAppData();
  return (
    <div className="on-dark flex h-full flex-col bg-navy-800 text-white">
      <div className={`flex h-16 shrink-0 items-center gap-3 border-b border-white/10 ${collapsed ? 'justify-center px-2' : 'px-4'}`}>
        <AppMark />
        {!collapsed && (
          <div className="min-w-0 flex-1 text-[14px] font-semibold leading-[1.2]">
            <p>Marketing Compliance</p>
            <p className="flex items-center gap-2">
              Checker
              <span className="rounded bg-gold-500 px-1.5 py-px text-[10px] font-semibold leading-4 text-navy-950">Internal Tool</span>
            </p>
          </div>
        )}
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="flex size-10 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavItem key={item.to} item={item} collapsed={collapsed} onNavigate={onNavigate} />
          ))}
        </ul>
      </nav>

      <div className="border-t border-white/10 p-3">
        <NavLink
          to="/settings#profile"
          onClick={onNavigate}
          title={collapsed ? `${app.profileName} · ${app.profileUnit}` : undefined}
          className={`flex items-center gap-3 rounded-lg p-2 hover:bg-white/6 ${collapsed ? 'justify-center' : ''}`}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
            {initials(app.profileName)}
          </span>
          <span className={collapsed ? 'sr-only' : 'min-w-0 flex-1 leading-tight'}>
            <span className="block truncate text-sm font-medium">{app.profileName}</span>
            <span className="block truncate text-xs text-white/70">{app.profileUnit}</span>
          </span>
        </NavLink>
        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className={`mt-2 flex h-10 w-full items-center gap-3 rounded-lg text-sm text-white/75 hover:bg-white/6 hover:text-white ${
              collapsed ? 'justify-center' : 'px-3'
            }`}
          >
            {collapsed ? <ChevronsRight className="size-[18px]" aria-hidden="true" /> : <ChevronsLeft className="size-[18px]" aria-hidden="true" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        )}
      </div>
    </div>
  );
}
