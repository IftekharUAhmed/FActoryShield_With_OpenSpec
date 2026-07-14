import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { Navigate, useParams, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/features/shell/AppShell';
import { RequireAuth } from '@/features/auth/guards/RequireAuth';
import { RoleGuard } from '@/features/auth/guards/RoleGuard';
import {
  ApproverBlockCard,
  APPROVER_BLOCK_MESSAGE,
} from '@/features/incidents/components/ApproverBlockCard';
import { AdminSubPageStub } from '@/features/admin/pages/AdminSubPageStub';
import { GovernanceSubPageStub } from '@/features/governance/pages/GovernanceSubPageStub';

/* --------------------------------------------------------------------------
 * Lazy-loaded feature pages with Suspense wrappers so the route table
 * below stays declarative. Each feature slice ships its own bundle.
 * -------------------------------------------------------------------------- */
const LazyApproverQueue = lazy(() =>
  import('@/features/approvals/pages/ApproverQueuePage').then((m) => ({ default: m.ApproverQueuePage })),
);
const LazyResolverWorkspace = lazy(() =>
  import('@/features/resolver/pages/ResolverWorkspacePage').then((m) => ({ default: m.ResolverWorkspacePage })),
);
const LazyGovernanceDashboard = lazy(() =>
  import('@/features/governance/pages/GovernanceDashboardPage').then((m) => ({ default: m.GovernanceDashboardPage })),
);
const LazyEscalationRegister = lazy(() =>
  import('@/features/governance/pages/EscalationRegisterPage').then((m) => ({ default: m.EscalationRegisterPage })),
);
const LazyAdminDashboard = lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const LazyApproverDecisions = lazy(() =>
  import('@/features/approvals/pages/ApproverDecisionsPage').then((m) => ({ default: m.ApproverDecisionsPage })),
);
const LazyAllIncidents = lazy(() =>
  import('@/features/incidents/pages/AllIncidentsPage').then((m) => ({ default: m.AllIncidentsPage })),
);

/**
 * Generic prop-tolerating Suspense wrapper. LazyExoticComponent<T> already
 * matches the route-table's `element` slot (a plain component reference)
 * — wrapping it in Suspense keeps a single Suspense boundary per route
 * entry. The wrapper intentionally does NOT narrow props to `unknown`
 * because some of our route components (AdminSubPageStub,
 * GovernanceSubPageStub) accept explicit props via the route loader
 * pattern.
 */
function Susp_(Comp: LazyExoticComponent<ComponentType<unknown>>) {
  return function SuspenseWrapper() {
    return (
      <Suspense fallback={null}>
        <Comp />
      </Suspense>
    );
  };
}

const ApproverQueueLazy       = Susp_(LazyApproverQueue);
const ResolverWorkspaceLazy   = Susp_(LazyResolverWorkspace);
const GovernanceDashboardLazy = Susp_(LazyGovernanceDashboard);
const EscalationRegisterLazy  = Susp_(LazyEscalationRegister);
const AdminDashboardLazy      = Susp_(LazyAdminDashboard);
const ApproverDecisionsLazy   = Susp_(LazyApproverDecisions);
const AllIncidentsLazy        = Susp_(LazyAllIncidents);

/**
 * Redirects legacy `/reports/:ref/:tab` deep-links to the real incident
 * detail page so the wizard's confirmation screen — and any bookmarked
 * Reporter URLs — land on the correct tab instead of rendering the list.
 */
function ReporterIncidentRedirect() {
  const params = useParams<{ ref: string; tab: string }>();
  const ref = encodeURIComponent(params.ref ?? '');
  const tab = params.tab && params.tab.length > 0 ? params.tab : 'overview';
  return <Navigate to={`/incidents/${ref}/${tab}`} replace />;
}

/* --------------------------------------------------------------------------
 *  Approver block — APPROVER.md §6 + PRD §8.2 APR-04.
 *
 *  Approvers MAY inspect reporter-submitted evidence (Attachments tab)
 *  in a strictly READ-ONLY presentation so they can make an informed
 *  decision. Approvers MUST NOT see Investigation, Root Cause, CAPA,
 *  Audit, Linked, Resolution Progress, or Escalation tabs. They receive
 *  the exact block message:
 *    "You do not have permission to view the Investigation tab. This
 *     section is reserved for Resolvers and Monitoring Governance."
 *
 *  Defense in depth (FRONTEND_ARCHITECTURE §3.3.1):
 *    1. Each restricted tab below is wrapped in
 *       <RoleGuard roles={…} fallback={<ApproverBlockRoute/>}> so the
 *       Approver hits the block on direct URL access.
 *    2. The IncidentDetailLayout filters its visible tabs by the same
 *       persona allow-list at render time (denied tabs never enter the
 *       DOM at all).
 *    3. The query hooks will surface a synthetic 403 → the component
 *       can render the same block if needed.
 *    4. The backend independently returns 403 + writes
 *       identity_access_audit (`role_insufficient`).
 * -------------------------------------------------------------------------- */
function ApproverBlockRoute({ returnTo }: { returnTo: string }) {
  return <ApproverBlockCard returnTo={returnTo} message={APPROVER_BLOCK_MESSAGE} />;
}

/* --------------------------------------------------------------------------
 *  Lazy tab components — declared once, consumed by the route tree.
 * -------------------------------------------------------------------------- */
const LazyTabInvestigation = lazy(() =>
  import('@/features/incidents/tabs/TabInvestigation').then((m) => ({ default: m.TabInvestigation })),
);
const LazyTabRca = lazy(() =>
  import('@/features/incidents/tabs/TabRca').then((m) => ({ default: m.TabRca })),
);
const LazyTabCapa = lazy(() =>
  import('@/features/incidents/tabs/TabCapa').then((m) => ({ default: m.TabCapa })),
);
const LazyTabAttachments = lazy(() =>
  import('@/features/incidents/tabs/TabAttachments').then((m) => ({ default: m.TabAttachments })),
);
const LazyTabHistory = lazy(() =>
  import('@/features/incidents/tabs/TabHistory').then((m) => ({ default: m.TabHistory })),
);
const LazyTabAudit = lazy(() =>
  import('@/features/incidents/tabs/TabAudit').then((m) => ({ default: m.TabAudit })),
);
const LazyTabLinked = lazy(() =>
  import('@/features/incidents/tabs/TabLinked').then((m) => ({ default: m.TabLinked })),
);
const LazyTabDispute = lazy(() =>
  import('@/features/incidents/tabs/TabDispute').then((m) => ({ default: m.TabDispute })),
);
const LazyTabResolutionProgress = lazy(() =>
  import('@/features/incidents/tabs/TabResolutionProgress').then((m) => ({ default: m.TabResolutionProgress })),
);
const LazyTabEscalation = lazy(() =>
  import('@/features/incidents/tabs/TabEscalation').then((m) => ({ default: m.TabEscalation })),
);

const InvestigationLazy        = Susp_(LazyTabInvestigation);
const RcaLazy                  = Susp_(LazyTabRca);
const CapaLazy                 = Susp_(LazyTabCapa);
const AttachmentsLazy          = Susp_(LazyTabAttachments);
const HistoryLazy              = Susp_(LazyTabHistory);
const AuditLazy                = Susp_(LazyTabAudit);
const LinkedLazy               = Susp_(LazyTabLinked);
const DisputeLazy              = Susp_(LazyTabDispute);
const ResolutionProgressLazy   = Susp_(LazyTabResolutionProgress);
const EscalationLazy           = Susp_(LazyTabEscalation);

/* --------------------------------------------------------------------------
 *  Central route table. Keep paths stable — they are referenced from the
 *  sidebar, breadcrumbs, and notification deep-links.
 * -------------------------------------------------------------------------- */
export const routes: RouteObject[] = [
  {
    path: '/login',
    lazy: () => import('@/features/auth/pages/AuthPage').then((m) => ({ Component: m.AuthPage })),
  },

  /* ---- AUTHENTICATED APP SHELL ---- */
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      {
        index: true,
        lazy: () => import('@/features/shell/pages/HomePage').then((m) => ({ Component: m.HomePage })),
      },

      // ----- Reporter surface -----
      {
        path: 'new',
        lazy: () =>
          import('@/features/incidents/pages/ReporterWizardPage').then((m) => ({
            Component: m.ReporterWizardPage,
          })),
      },
      {
        path: 'portal',
        lazy: () =>
          import('@/features/incidents/pages/ReporterPortalPage').then((m) => ({
            Component: m.ReporterPortalPage,
          })),
      },
      {
        path: 'reports',
        lazy: () =>
          import('@/features/incidents/pages/MyReportsPage').then((m) => ({
            Component: m.MyReportsPage,
          })),
      },
      {
        path: 'reports/:ref/:tab',
        element: <ReporterIncidentRedirect />,
      },
      {
        path: 'drafts',
        lazy: () =>
          import('@/features/incidents/pages/OfflineDraftsPage').then((m) => ({
            Component: m.OfflineDraftsPage,
          })),
      },

      // ----- Approver surface -----
      {
        path: 'approvals',
        element: (
          <RoleGuard roles={['Approver', 'Administrator']}>
            <ApproverQueueLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'decisions',
        element: (
          <RoleGuard roles={['Approver', 'Administrator']}>
            <ApproverDecisionsLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'incidents/all',
        element: (
          <RoleGuard roles={['Approver', 'Resolver', 'Administrator']}>
            <AllIncidentsLazy />
          </RoleGuard>
        ),
      },

      // ----- Resolver surface -----
      {
        path: 'resolver',
        element: (
          <RoleGuard roles={['Resolver', 'Administrator']}>
            <ResolverWorkspaceLazy />
          </RoleGuard>
        ),
      },

      // ----- System Admin surface -----
      {
        path: 'admin',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminDashboardLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/decisions',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Review decisions" description="Top approver and resolver decisions across the org. Rubber-stamp auto-flag surfaces quick approvals submitted in <2 s." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/insights',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="AI insights" description="Pattern, anomaly, data-quality, and operational-recommendation cards. Admin-toggled; human-validated." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/incidents',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Incidents for IT" description="Flagged incidents: missing factory references, hash collisions, anomalous reporters, failed MIME validation." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/users',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Users & roles" description="Search, role/status/factory filters, deactivate (dual-control), MFA reset, role multi-select." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/factories',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Factories & lines" description="Two-tab: Factories (factory/department) and Lines (factory/department/line/area/machine). CRUD with audit." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/qr',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="QR labels" description="Generate and print printable A4 QR label sheets for machines." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/feature-flags',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Feature flags" description="Platform toggles for AI, real-time SLA, exports, multilingual, etc." />
          </RoleGuard>
        ),
      },
      {
        path: 'admin/audit',
        element: (
          <RoleGuard roles={['Administrator', 'SystemAdmin']}>
            <AdminSubPageStub title="Admin audit log" description="This Administrator's actions over the last 90 days. The org-wide Configuration Audit Log lives under /governance/audit-log." />
          </RoleGuard>
        ),
      },

      // ----- Governance surface -----
      {
        path: 'governance',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceDashboardLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/sla',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="SLA"
              description="Three vertical sections — SLA Monitor (live), SLA Policies (per-category × per-tier thresholds), and SLA Breach Register (historical, closeable)."
            />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/disputes',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="Dispute management"
              description="Lifecycle Opened → UnderReview → Upheld / Rejected / Reopened. Decision Note (≥20 chars) required; writes DISPUTE_UPHELD / DISPUTE_REJECTED."
            />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/identity-audit',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="Identity access audit"
              description="Reveal log + unauthorized-attempt alerts with spike detection on >3 / 10 min from the same actor. Identity protection settings."
            />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/audit-log',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="Configuration audit log"
              description="Immutable change record for SLA policies, identity rules, escalation chains, factories/lines CRUD, role assignments, feature flags."
            />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/analytics',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="Analytics & reports"
              description="12 sub-tabs: Incident Trend, Department Performance, Root Cause Analysis, Repeat Incidents, CAPA Report, Resolution Time, SLA Compliance, Factory Comparison, Submission Funnel, Escalation Register, Audit Exceptions, CAPA Effectiveness."
            />
          </RoleGuard>
        ),
      },
      {
        path: 'governance/notifications',
        element: (
          <RoleGuard roles={['MonitoringGovernance', 'Administrator']}>
            <GovernanceSubPageStub
              title="Notifications"
              description="Broadcast org-wide announcements. Resend and Retract actions. All events flow into the audit log."
            />
          </RoleGuard>
        ),
      },

      // Legacy alias kept for backward compatibility with any deep-links.
      {
        path: 'escalations',
        element: (
          <RoleGuard roles={['Approver', 'MonitoringGovernance', 'Administrator']}>
            <EscalationRegisterLazy />
          </RoleGuard>
        ),
      },
    ],
  },

  /* ---- INCIDENT DETAIL ----
   * Each restricted tab is wrapped in a RoleGuard that produces the
   * ApproverBlockCard fallback (the exact APPROVER_BLOCK_MESSAGE
   * constant). The IncidentDetailLayout also filters its visible tabs by
   * the same per-persona allow-list so denied tabs never enter the DOM.
   */
  {
    path: '/incidents/:ref',
    lazy: () =>
      import('@/features/incidents/pages/IncidentDetailLayout').then((m) => ({
        Component: m.IncidentDetailLayout,
      })),
    children: [
      { index: true, element: <Navigate to="overview" replace /> },

      /* Open to anyone with a valid token */
      { path: 'overview', lazy: () => import('@/features/incidents/tabs/TabOverview').then((m) => ({ Component: m.TabOverview })) },
      { path: 'timeline', lazy: () => import('@/features/incidents/tabs/TabTimeline').then((m) => ({ Component: m.TabTimeline })) },
      { path: 'comments', lazy: () => import('@/features/incidents/tabs/TabComments').then((m) => ({ Component: m.TabComments })) },

      /* Reporter + above can open a dispute */
      {
        path: 'dispute',
        element: (
          <RoleGuard roles={['Reporter', 'Approver', 'Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}>
            <DisputeLazy />
          </RoleGuard>
        ),
      },

      /* Approver-BLOCKED tabs — Approver sees the verbatim block message. */
      {
        path: 'investigation',
        element: (
          <RoleGuard
            roles={['Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <InvestigationLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'rca',
        element: (
          <RoleGuard
            roles={['Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <RcaLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'capa',
        element: (
          <RoleGuard
            roles={['Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <CapaLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'attachments',
        element: (
          <RoleGuard
            roles={['Reporter', 'Approver', 'Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
          >
            <AttachmentsLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'history',
        element: (
          <RoleGuard
            roles={['Approver', 'Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <HistoryLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'audit',
        element: (
          <RoleGuard
            roles={['MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <AuditLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'linked',
        element: (
          <RoleGuard
            roles={['MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <LinkedLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'resolution-progress',
        element: (
          <RoleGuard
            roles={['Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}
            fallback={<ApproverBlockRoute returnTo="/approvals" />}
          >
            <ResolutionProgressLazy />
          </RoleGuard>
        ),
      },
      {
        path: 'escalation',
        element: (
          <RoleGuard roles={['Resolver', 'MonitoringGovernance', 'Administrator', 'SystemAdmin']}>
            <EscalationLazy />
          </RoleGuard>
        ),
      },
    ],
  },

  {
    path: '*',
    lazy: () => import('@/features/shell/pages/NotFoundPage').then((m) => ({ Component: m.NotFoundPage })),
  },
];
