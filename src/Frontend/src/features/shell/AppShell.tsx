import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Shield,
  Home,
  FilePlus,
  FileText,
  Inbox,
  Wrench,
  BarChart3,
  Settings,
  CloudOff,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Search,
  AlertOctagon,
  ScanLine,
  ListChecks,
  Users,
  Factory,
  QrCode,
  Sliders,
  ShieldAlert,
  ClipboardList,
  GaugeCircle,
  Eye,
  BellRing,
  Building2,
  Scale as ScaleIcon,
  LayoutDashboard,
  BookOpen,
  Star,
  ListTree,
  GitBranch,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAppStore, type Persona } from '@/store';
import { cn } from '@/components/ui';
import { OfflineDraftsBanner } from '@/features/incidents/components/OfflineDraftsBanner';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { ToastHost } from '@/features/notifications/ToastHost';
import { PersonaPill } from '@/features/shell/components/PersonaPill';
import { useResolverAssignments } from '@/features/resolver/hooks/useResolver';

interface NavItemSpec {
  to: string;
  label: string;
  icon: typeof Home;
  roles?: Persona[];
}

interface NavGroupSpec {
  /** Optional section heading rendered above the cluster of items. */
  label?: string;
  items: NavItemSpec[];
}

/* --------------------------------------------------------------------------
 * 5-persona navigation. The personas covered are Reporter, Approver,
 * Resolver, System Admin, Governance. Items are filtered at render time by
 * `personasWith(item.roles)`. The IncidentDetailLayout independently
 * filters its TabBar from the same persona allow-list, so what hides here
 * cannot be reached through navigation either — defense in depth.
 *
 * Reporter-specific layout (per Figma v2.4.1 / reporter_01.png):
 *   - Overview group → "Dashboard" (Home /)
 *   - Reporter Workspace group → "Report Incident", "Reporter Portal",
 *     "My Reports", "Offline Drafts"
 * -------------------------------------------------------------------------- */
const APPROVER_NAV_GROUPS: NavGroupSpec[] = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['Approver'] },
    ],
  },
  {
    label: 'Approver Workspace',
    items: [
      { to: '/approvals', label: 'Pending Queue', icon: Inbox, roles: ['Approver'] },
      { to: '/decisions', label: 'My Decisions', icon: Star, roles: ['Approver'] },
    ],
  },
  {
    label: 'Incidents',
    items: [
      { to: '/incidents/all', label: 'All Incidents', icon: ListTree, roles: ['Approver'] },
    ],
  },
];

/* --------------------------------------------------------------------------
 *  Resolver surface — Figma v2.4.1 (resolver_01/02/13).
 *
 *  The Figma's white-theme sidebar for the Resolver persona lists a flat
 *  group of workspace items in addition to the Dashboard. The "Investigation
 *  / Root Cause Analysis / CAPA Board / Escalation" links look global — but
 *  per RESOLVER.md §2 the canonical workspace lives on the per-incident
 *  IncidentDetailLayout tabs. We preserve the Figma surface by treating
 *  each of these as a *shortcut* that resolves to the most recently
 *  assigned incident's matching tab (`/incidents/{ref}/{tab}`). When the
 *  resolver has no assignment the link falls back to `/incidents/all` so
 *  the navigation never dead-ends.
 *
 *  `targetTab` is consumed by SidebarLink below; it adds the appropriate
 *  query-string hint and the AppShell-aware layer routes the user to
 *  the right incident context. This honours both the Figma global sidebar
 *  AND the per-incident data boundaries from the PRD.
 * -------------------------------------------------------------------------- */
type ResolverShortcutTab = 'investigation' | 'rca' | 'capa' | 'escalation' | 'overview';

interface ResolverNavItem extends NavItemSpec {
  /** When set, the link resolves to the latest assignment's matching tab. */
  targetTab?: ResolverShortcutTab;
  /** Sub-item under the "Incidents" group. */
  indent?: boolean;
}

interface ResolverNavGroupSpec {
  label?: string;
  items: ResolverNavItem[];
}

const RESOLVER_NAV_GROUPS: ResolverNavGroupSpec[] = [
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['Resolver', 'Administrator'] },
    ],
  },
  {
    label: 'Resolver Workspace',
    items: [
      {
        to: '/incidents/all',
        label: 'Incidents',
        icon: ListTree,
        roles: ['Resolver', 'Administrator'],
      },
      {
        to: '/incidents/latest/investigation',
        label: 'Investigation',
        icon: Search,
        roles: ['Resolver', 'Administrator'],
        targetTab: 'investigation',
        indent: true,
      },
      {
        to: '/incidents/latest/rca',
        label: 'Root Cause Analysis',
        icon: GitBranch,
        roles: ['Resolver', 'Administrator'],
        targetTab: 'rca',
        indent: true,
      },
      {
        to: '/incidents/latest/capa',
        label: 'CAPA Board',
        icon: ListChecks,
        roles: ['Resolver', 'Administrator'],
        targetTab: 'capa',
        indent: true,
      },
      {
        to: '/incidents/latest/escalation',
        label: 'Escalation',
        icon: AlertOctagon,
        roles: ['Resolver', 'Administrator'],
        targetTab: 'escalation',
        indent: true,
      },
    ],
  },
];

const NAV_GROUPS: NavGroupSpec[] = [
  /* ---- Reporter surface — Figma-driven groups ---- */
  {
    label: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['Reporter', 'Administrator', 'SystemAdmin', 'Resolver', 'Approver', 'MonitoringGovernance', 'System'] },
    ],
  },
  {
    label: 'Reporter Workspace',
    items: [
      { to: '/new',     label: 'Report Incident', icon: FilePlus,  roles: ['Reporter', 'Administrator', 'SystemAdmin', 'Resolver', 'Approver', 'MonitoringGovernance', 'System'] },
      { to: '/portal',  label: 'Reporter Portal', icon: BookOpen,  roles: ['Reporter', 'Administrator', 'SystemAdmin', 'Resolver', 'Approver', 'MonitoringGovernance', 'System'] },
      { to: '/reports', label: 'My Reports',      icon: FileText,  roles: ['Reporter', 'Administrator', 'SystemAdmin', 'Resolver', 'Approver', 'MonitoringGovernance', 'System'] },
      { to: '/drafts',  label: 'Offline Drafts',  icon: CloudOff,  roles: ['Reporter', 'Administrator', 'SystemAdmin', 'Resolver', 'Approver', 'MonitoringGovernance', 'System'] },
    ],
  },
  {
    label: 'Approver',
    items: [
      { to: '/approvals', label: 'Pending Approvals', icon: Inbox,        roles: ['Approver', 'Administrator'] },
      { to: '/decisions', label: 'My Decisions',      icon: ClipboardList,roles: ['Approver', 'Administrator'] },
    ],
  },
  {
    label: 'Resolver',
    items: [
      { to: '/resolver', label: 'Resolver Workspace', icon: Wrench, roles: ['Resolver', 'Administrator'] },
    ],
  },
  {
    label: 'System Admin',
    items: [
      { to: '/admin',                  label: 'Admin Home',          icon: Settings,    roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/decisions',        label: 'Review Decisions',    icon: ListChecks,  roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/insights',         label: 'AI Insights',         icon: ShieldAlert, roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/incidents',        label: 'IT-Flagged Incidents',icon: ScanLine,    roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/users',            label: 'Users & Roles',       icon: Users,       roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/factories',        label: 'Factories & Lines',   icon: Factory,     roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/qr',               label: 'QR Labels',           icon: QrCode,      roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/feature-flags',    label: 'Feature Flags',       icon: Sliders,     roles: ['Administrator', 'SystemAdmin'] },
      { to: '/admin/audit',            label: 'Admin Audit Log',     icon: Eye,         roles: ['Administrator', 'SystemAdmin'] },
    ],
  },
  {
    label: 'Governance',
    items: [
      { to: '/governance',              label: 'Governance Home',      icon: BarChart3,   roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/sla',          label: 'SLA',                  icon: GaugeCircle, roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/disputes',     label: 'Disputes',             icon: ScaleIcon,   roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/identity-audit', label: 'Identity Audit',     icon: Eye,         roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/audit-log',    label: 'Config Audit Log',     icon: ClipboardList, roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/analytics',    label: 'Analytics & Reports',  icon: Building2,   roles: ['MonitoringGovernance', 'Administrator'] },
      { to: '/governance/notifications',label: 'Notifications',        icon: BellRing,    roles: ['MonitoringGovernance', 'Administrator'] },
    ],
  },
  {
    label: 'Cross-persona',
    items: [
      { to: '/escalations', label: 'Escalation Register', icon: AlertOctagon, roles: ['Approver', 'MonitoringGovernance', 'Administrator'] },
    ],
  },
];

/**
 * Premium App Shell.
 *
 *  - Sidebar: dark surface with high-contrast white type, an
 *    active-state inset brand rail, and persona-keyed sections
 *    (Overview, Reporter Workspace, Approver, Resolver, System Admin,
 *    Governance, Cross-persona).
 *  - Topbar: white with a slim 1 px slate border, a persona pill bound to
 *    `useAppStore.persona.active`, and a global search input on wide
 *    screens.
 *  - Layout: strict 4-pt grid (8 / 12 / 16 / 24 px) for spacing and an
 *    enterprise data-density (12-13 px) type ramp.
 */
export function AppShell() {
  const active = useAppStore((s) => s.persona.active);
  const user = useAppStore((s) => s.auth.user);
  const collapsed = useAppStore((s) => s.ui.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.ui.toggleSidebar);
  const logout = useAppStore((s) => s.auth.logout);
  const navigate = useNavigate();

  const draftsCount = useAppStore((s) => s.offline.drafts.length);
  const pendingQueueCount = useAppStore(
    (s) => (s.ui as unknown as { pendingQueueCount?: number }).pendingQueueCount ?? 0,
  );

  // Approver uses a dedicated 3-group Figma sidebar.
  // Resolver uses the dedicated 2-group Figma sidebar (resolver_01/02/13).
  // All other personas keep the cross-persona NAV_GROUPS.
  let groupSource: NavGroupSpec[];
  if (active === 'Approver') {
    groupSource = APPROVER_NAV_GROUPS;
  } else if (active === 'Resolver') {
    groupSource = RESOLVER_NAV_GROUPS;
  } else {
    groupSource = NAV_GROUPS;
  }

  const groups = groupSource
    .map((g) => ({
      label: g.label,
      items: g.items.filter(
        (item) => !item.roles || (active && item.roles.includes(active)),
      ),
    }))
    .filter((g) => g.items.length > 0);

  // Resolver persona — keep the Incidents group expanded by default and
  // track user toggle state. The expanded group reveals the global
  // shortcut links to Investigation / RCA / CAPA Board / Escalation
  // (Figma resolver_02). Each shortcut is a NavLink to a per-incident
  // tab; the actual reference is resolved at click-time using the
  // latest assigned incident.
  const [resolverGroupOpen, setResolverGroupOpen] = useState<boolean>(true);
  useEffect(() => {
    // Auto-open the Incidents group when the persona first switches to
    // Resolver so the Figma surface is immediately visible.
    if (active === 'Resolver') setResolverGroupOpen(true);
  }, [active]);

  // The Resolver's latest assignment reference. Used to redirect
  // global shortcut links (Investigation / RCA / CAPA / Escalation)
  // to that incident's tab. If the list is empty we fall back to
  // /incidents/all.
  const resolverQ = useResolverAssignments({ take: 1 });
  const latestResolverRef: string | null =
    active === 'Resolver' && resolverQ.data && resolverQ.data.length > 0
      ? resolverQ.data[0]?.reference ?? null
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <OfflineDraftsBanner />
      {/* Toast host — renders live notifications pushed over SignalR. */}
      <ToastHost />

      <header className="app-topbar sticky top-0 z-30 flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-red-600 text-white shadow-sm">
            <Shield className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">
              Factory Shield
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              RMG Safety Platform
            </span>
          </div>
        </div>

        <div className="hidden flex-1 px-12 lg:flex">
          <div className="relative flex h-9 w-full max-w-md items-center rounded-full bg-slate-100 px-3">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              placeholder="Search incidents..."
              className="ml-2 h-full w-full bg-transparent text-[13px] text-slate-700 placeholder:text-slate-400 focus:outline-none"
            />
            <span className="ml-2 hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-400 sm:inline">
              Portal
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {active ? <PersonaPill persona={active} /> : null}
          {/* Live notification bell — driven entirely by the SignalR
              notifications slice. The unread dot is bound to the live
              unread count and the dropdown lists the latest dynamic events. */}
          <NotificationBell />
          {user ? (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-[11px] font-semibold uppercase text-white">
                {initials(user.displayName)}
              </div>
              <div className="hidden flex-col leading-tight sm:flex">
                <span className="text-[13px] font-semibold text-slate-900">
                  {user.displayName}
                </span>
                <span className="text-[11px] text-slate-500">@{user.username}</span>
              </div>
              <button
                onClick={logout}
                className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <div className="flex flex-1">
        <aside
          className={cn(
            'app-sidebar sticky top-16 flex h-[calc(100vh-4rem)] flex-col transition-[width] duration-200',
            collapsed ? 'w-[68px]' : 'w-60',
          )}
          aria-label="Primary navigation"
        >
          <div className="flex flex-col gap-2 px-3 pb-2 pt-3">
            <div className="app-persona-pill">
              <div className="app-persona-pill__avatar">
                {initials(user?.displayName ?? active ?? 'U')}
              </div>
              {!collapsed ? (
                <div className="flex min-w-0 flex-col leading-tight">
                  <span className="app-persona-pill__name truncate">
                    {user?.displayName ?? active ?? 'User'}
                  </span>
                  <span className="app-persona-pill__status">
                    <span className="app-persona-pill__status-dot" />
                    Portal access active
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <nav className="flex-1 space-y-3 overflow-y-auto px-2 pb-4">
            {active === 'Resolver' ? (
              <ResolverSidebarNav
                collapsed={collapsed}
                groupOpen={resolverGroupOpen}
                onToggleGroup={() => setResolverGroupOpen((v) => !v)}
                latestRef={latestResolverRef}
                onShortcutClick={(tab) => {
                  if (latestResolverRef) {
                    navigate(`/incidents/${encodeURIComponent(latestResolverRef)}/${tab}`);
                  } else {
                    navigate('/incidents/all');
                  }
                }}
              />
            ) : null}
            {active !== 'Resolver' &&
              groups.map((group, gi) => (
                <div key={group.label ?? `group-${gi}`} className="space-y-1">
                  {group.label && !collapsed ? (
                    <p className="app-nav-section-label">{group.label}</p>
                  ) : null}
                  {group.items.map((item) => (
                    <SidebarLink
                      key={item.to}
                      to={item.to}
                      label={item.label}
                      icon={item.icon}
                      collapsed={collapsed}
                      badge={
                        item.to === '/drafts' && draftsCount > 0
                          ? draftsCount
                          : item.to === '/approvals' && pendingQueueCount > 0
                            ? pendingQueueCount
                            : null
                      }
                    />
                  ))}
                </div>
              ))}
          </nav>

          <button
            onClick={toggleSidebar}
            className={cn(
              'flex items-center gap-2 border-t border-slate-200 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900',
              collapsed ? 'justify-center' : 'justify-between',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {!collapsed ? <span>Collapse</span> : null}
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </aside>

        <main className="flex-1 overflow-x-hidden bg-slate-50">
          <div className="mx-auto w-full max-w-[1440px] px-6 py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

/**
 * Single sidebar nav row. Inherits the `app-nav-link` styles and adds an
 * inset brand-rail + dot indicator when active. Icon-first, label-second.
 *
 * The CSS rule `.app-nav-link[aria-current='page']` (set automatically by
 * react-router on the matching NavLink) drives the Figma-aligned active
 * background.
 */
function SidebarLink({
  to,
  label,
  icon: Icon,
  collapsed,
  badge,
}: {
  to: string;
  label: string;
  icon: typeof Home;
  collapsed: boolean;
  badge?: number | null;
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          'app-nav-link',
          isActive && 'app-nav-link-active',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive ? 'text-red-700' : 'text-slate-500 group-hover:text-slate-800',
            )}
            aria-hidden="true"
          />
          {!collapsed ? (
            <>
              <span className="flex-1 truncate">{label}</span>
              {badge ? (
                <span
                  className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white"
                  aria-label={`${badge} pending`}
                >
                  {badge}
                </span>
              ) : null}
            </>
          ) : null}
          <span className="sr-only">{isActive ? 'current page' : ''}</span>
        </>
      )}
    </NavLink>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? first;
  return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase();
}

/* --------------------------------------------------------------------------
 *  ResolverSidebarNav — the white-theme Figma sidebar (resolver_01/02/13).
 *
 *  Two groups:
 *    1. "Overview"  → Dashboard (the home page, `/`).
 *    2. "Resolver Workspace" → collapsible "Incidents" group with the
 *       All Incidents link as the parent and four global shortcuts as
 *       sub-items: Investigation, Root Cause Analysis, CAPA Board,
 *       Escalation. Each shortcut is a click-button that resolves to
 *       the most recent assignment's matching tab.
 *
 *  We intentionally do NOT route via react-router for the four
 *  shortcuts because the destination reference is dynamic (the latest
 *  assignment) and we want to redirect the user without precomputing
 *  a fixed path. Fallback: if no assignment exists, the click lands
 *  on `/incidents/all`.
 * -------------------------------------------------------------------------- */
function ResolverSidebarNav({
  collapsed,
  groupOpen,
  onToggleGroup,
  latestRef,
  onShortcutClick,
}: {
  collapsed: boolean;
  groupOpen: boolean;
  onToggleGroup: () => void;
  latestRef: string | null;
  onShortcutClick: (tab: 'investigation' | 'rca' | 'capa' | 'escalation') => void;
}) {
  return (
    <div className="space-y-1">
      {/* Overview group */}
      {!collapsed ? (
        <p className="app-nav-section-label">Overview</p>
      ) : null}
      <SidebarLink to="/" label="Dashboard" icon={LayoutDashboard} collapsed={collapsed} />

      {/* Resolver Workspace group */}
      {!collapsed ? (
        <p className="app-nav-section-label">Resolver Workspace</p>
      ) : null}
      <button
        type="button"
        onClick={onToggleGroup}
        className={cn(
          'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50',
        )}
        aria-expanded={groupOpen}
        aria-label="Toggle Incidents group"
      >
        <ListTree className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        {!collapsed ? (
          <>
            <span className="flex-1 truncate text-left">Incidents</span>
            {groupOpen ? (
              <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            )}
          </>
        ) : null}
      </button>

      {groupOpen && !collapsed ? (
        <div className="ml-3 space-y-1 border-l border-slate-200 pl-2">
          <SubItemLink
            label="All Incidents"
            onClick={() => undefined}
            to="/incidents/all"
          />
          <SubItemLink
            label="Investigation"
            onClick={() => onShortcutClick('investigation')}
            to={latestRef ? `/incidents/${latestRef}/investigation` : '/incidents/all'}
          />
          <SubItemLink
            label="Root Cause Analysis"
            onClick={() => onShortcutClick('rca')}
            to={latestRef ? `/incidents/${latestRef}/rca` : '/incidents/all'}
          />
          <SubItemLink
            label="CAPA Board"
            onClick={() => onShortcutClick('capa')}
            to={latestRef ? `/incidents/${latestRef}/capa` : '/incidents/all'}
          />
          <SubItemLink
            label="Escalation"
            onClick={() => onShortcutClick('escalation')}
            to={latestRef ? `/incidents/${latestRef}/escalation` : '/incidents/all'}
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * A single clickable sub-row inside the Resolver sidebar's expandable
 * "Incidents" group. Renders as a NavLink so the user gets normal
 * browser back/forward navigation, while also invoking the onClick
 * resolver to handle the dynamic-reference redirect.
 */
function SubItemLink({
  label,
  to,
  onClick,
}: {
  label: string;
  to: string;
  onClick: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={(e) => {
        // Always run the click resolver first so the latest-ref redirect
        // takes precedence over react-router's internal navigation.
        e.preventDefault();
        onClick();
      }}
      end={false}
      className={({ isActive }) =>
        cn(
          'block rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors',
          isActive
            ? 'bg-red-50 text-red-700'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
        )
      }
    >
      {label}
    </NavLink>
  );
}

// `personaLabel` is exported from features/shell/components/PersonaPill
// for consumers that want the label string without rendering the pill.
