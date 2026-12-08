import { NavLink } from 'react-router';
import { ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import { NAV_ITEMS, initials } from './navigation.js';
import { useAppData } from '../../context/AppDataContext.jsx';

/** Mandiri wing, traced from the logo, in source units (1579 x 330). */
export const WING_PATH =
  'M0 220L313 42C363 15 463 0 518 60L568 125C613 175 683 160 693 148L898 28C963-5 1053-10 1098 45L1153 110C1193 155 1243 148 1278 133C1333 110 1383 75 1408 65C1443 45 1493 45 1518 75L1579 160L1363 288C1313 312 1253 305 1218 265C1173 205 1133 165 1088 158C1023 155 963 175 928 195L778 300C743 318 693 325 678 300L633 240C593 195 563 180 543 175C503 168 453 165 373 205L188 318C153 335 93 330 58 290Z';

export function AppMark({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="7" fill="#003D79" stroke="rgba(255,255,255,0.25)" />
      <path d={WING_PATH} fill="#FFB700" transform="translate(3 13.3) scale(0.01647)" />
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
            <p>Checker</p>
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
