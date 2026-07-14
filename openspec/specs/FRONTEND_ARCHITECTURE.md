# FactoryShield — Frontend Architecture

**Status:** Phase 2 — 5-Role UI Aligned to Figma v2.4.1 Spec
**Stack:** Vite 5 + React 19 + TypeScript (strict) + TailwindCSS v4
**Date:** 2026-07-13
**Author:** Principal React 19 & UI/UX Architect

---

## 1. Executive Summary

FactoryShield is a multi-persona incident management frontend. This document is the **single source of truth** for the React 19 application structure, component decomposition, backend API mapping, and state management strategy.

**Architecture style:** Feature-sliced (vertical slices per business capability) layered on top of a small, design-system-first shared UI package.

**Personas (5):** Reporter, Approver, Resolver, **System Admin** (new), **Governance / Monitoring Governance** (new). Two new personas added in Phase 2: System Admin owns IT-operations cockpit and config; Governance owns SLA discipline, dispute management, identity audit, configuration audit, and org-wide analytics.

**Backend:** .NET 10 Web API at `/api/v1/*`, authenticated via JWT Bearer (demo-login in Development). CORS origins: `http://localhost:5173` (Vite) and `http://localhost:3000`.

> **API surface is unchanged.** This Phase 2 update is **frontend-only**:
> the .NET 10 backend exposes the same endpoints, the same JWT scheme,
> the same SignalR hub. The frontend now wires more routes, guards, and
> tab visibility to honor the 5-role Figma spec.

---

## 2. Top-Level Application Tree

```
<Root>
└── <QueryClientProvider>            ← TanStack Query
    └── <BrowserRouter>
        └── <Routes>                 ← React Router v6
            ├── /login               → <AuthPage/>
            ├── /                    → <AppShell/> (Persona-aware sidebar)
            │   ├── index           → <HomePage/>             (persona dashboard)
            │   ├── new             → <ReporterWizard/>       (8-step)
            │   ├── reports         → <MyReportsPage/>        (own reports)
            │   ├── approvals       → <ApproverQueuePage/>    [Approver]
            │   ├── decisions       → <ApproverDecisionsPage/>[Approver]
            │   ├── resolver        → <ResolverWorkspacePage/>[Resolver]
            │   ├── admin           → <AdminDashboardPage/>   [Sys Admin]
            │   ├── admin/decisions → <AdminDecisionsPage/>   [Sys Admin]
            │   ├── admin/insights  → <AdminInsightsPage/>    [Sys Admin]
            │   ├── admin/incidents → <AdminIncidentsPage/>   [Sys Admin]
            │   ├── admin/users     → <AdminUsersPage/>       [Sys Admin]
            │   ├── admin/factories → <AdminFactoriesPage/>   [Sys Admin]
            │   ├── admin/qr        → <AdminQrLabelsPage/>    [Sys Admin]
            │   ├── admin/feature-flags → <AdminFeatureFlagsPage/> [Sys Admin]
            │   ├── governance      → <GovernanceDashboard/>  [Governance]
            │   ├── governance/sla  → <GovernanceSlaPage/>    [Governance]
            │   ├── governance/disputes → <GovernanceDisputesPage/> [Governance]
            │   ├── governance/identity-audit → <GovernanceIdentityAuditPage/> [Governance]
            │   ├── governance/audit-log     → <GovernanceAuditLogPage/>     [Governance]
            │   ├── governance/analytics     → <GovernanceAnalyticsPage/>     [Governance]
            │   ├── governance/notifications → <GovernanceNotificationsPage/> [Governance]
            │   ├── drafts          → <OfflineDraftsPage/>
            │   └── reports/:ref/:tab → <ReporterIncidentDetailPage/>
            └── /incidents/:ref/*    → <IncidentDetailLayout/> (tab set varies by persona)
                ├── overview        → <TabOverview/>
                ├── timeline        → <TabTimeline/>
                ├── investigation   → <TabInvestigation/>           [Resolver + Governance]
                ├── rca             → <TabRca/>                     [Resolver + Governance]
                ├── capa            → <TabCapa/>                    [Resolver + Governance]
                ├── attachments     → <TabAttachments/>             [Resolver + Governance; Reporter uploads during incident creation only]
                ├── comments        → <TabComments/>
                ├── dispute         → <TabDispute/>                 [Reporter, Approver, Resolver, Governance]
                ├── history         → <TabHistory/>                 [Approver, Sys Admin]
                ├── audit           → <TabAudit/>                   [Governance]
                ├── linked          → <TabLinked/>                  [Sys Admin, Governance]
                ├── resolution-progress → <TabResolutionProgress/>  [Resolver + Governance]
                └── escalation      → <TabEscalation/>              [Resolver + Governance]
```

> **Persona tab matrix** — see §8.4 for the explicit allow/deny matrix
> for every persona × tab combination. The Figma defect that exposed
> `Investigation`/`Root Cause` to Approver is enforced as a strict
> block (see `APPROVER.md` §6 and §3.3 below).

---

## 3. Component Tree (Detailed)

### 3.1 App Shell & Navigation

```
<AppShell>
├── <OfflineDraftsBanner/>                ← sticky top alert if sync queue > 0
├── <TopBar/>
│   ├── <Logo/>
│   ├── <PersonaSwitcher/>                ← active persona (Zustand-driven)
│   ├── <NotificationBell/>               ← SignalR /hubs/notifications
│   └── <UserMenu/>
├── <Sidebar/>                            ← items filtered by active persona
│   ├── <NavItem to="/">         Home
│   ├── <NavItem to="/new">      New Report
│   ├── <NavItem to="/reports">  My Reports
│   ├── <NavItem to="/approvals">Pending Approvals        [Approver]
│   ├── <NavItem to="/decisions">Decisions                [Approver]
│   ├── <NavItem to="/resolver"> Resolver Workspace       [Resolver]
│   ├── <NavItem to="/admin">    Administration          [Sys Admin]
│   ├── <NavItem to="/governance">Governance              [Governance]
│   ├── <NavItem to="/drafts">   Offline Drafts
│   └── sub-items under each role group (lazy-rendered)
└── <ContentOutlet/>                      ← <Outlet/> from react-router
```

The sidebar uses `<RoleGuard roles={[...]}>` to hide navigation items the
current persona is not authorized for.

### 3.2 Reporter Wizard (8-step)

Route: `/new`. Uses local form state with `react-hook-form` + Zod; submit calls the `useCreateIncident` mutation.

```
<ReporterWizard>
├── <WizardHeader step={n}/>              ← 8-segment indicator (1/8 … 8/8)
└── <WizardBody>
    ├── Step 1 → <StepGeneralInfo/>       category, type, short title
    ├── Step 2 → <StepReporter/>          reporter identity, on-behalf-of picker
    ├── Step 3 → <StepDetails/>           description, observed time, voice-to-text
    ├── Step 4 → <StepLocation/>          factory / dept / line / QR prefill
    ├── Step 5 → <StepSeverity/>          severity chips + confidentiality toggle
    ├── Step 6 → <StepAttachments/>       multi-file uploader, SHA-256 client-side
    ├── Step 7 → <StepAiSummary/>         AI summary draft (admin-gated, human-validated)
    └── Step 8 → <StepReview/>            confirm + submit
<WizardFooter>
├── <BackButton/>
└── <NextButton/> | <SubmitButton/>       ← POST /api/v1/incidents
```

The wizard is wrapped in an `<OfflineAwareForm>` wrapper that intercepts submit and, if `navigator.onLine === false`, persists the payload to IndexedDB and routes the user to `/drafts`.

### 3.3 Incident Detail Page — Persona-Aware Tabs

Route: `/incidents/:ref`. Layout: persistent header with reference + SLA clock + status pill; tab bar (filtered by persona); tab content.

```
<IncidentDetailLayout>
├── <IncidentHeader>
│   ├── <ReferenceBadge/>                 ← INC-2026-000123
│   ├── <SeverityChip/>
│   ├── <StatusPill/>                     ← server-driven color
│   └── <SlaClock/>                       ← counts down live, breaches turn red
├── <TabBar tabs={visibleTabsForPersona}/>
└── <Outlet/>                             ← renders tab child route
```

`<TabBar tabs={...}>` is computed from `useAppStore.persona.active`. The
allowed/denied matrix is in §8.4. When a deep-link opens a denied tab,
the outlet swaps in the **Approver block card** (§3.3.1).

#### 3.3.1 Approver Block Card

Whenever an Approver navigates to a denied tab (Investigation, Root
Cause, CAPA, Attachments-new, Audit, Dispute, Resolution Progress,
History, Linked), the layout renders the exact error:

> **You do not have permission to view the Investigation tab. This
> section is reserved for Resolvers and Monitoring Governance.**

The string is a constant `APPROVER_BLOCK_MESSAGE` shared by every denied
tab. The card uses `bg-red-50 border-l-4 border-red-500` styling and a
"Return to queue" CTA pointing to `/approvals`. See `APPROVER.md` §6 for
the full block contract and the four-layer enforcement matrix.

#### 3.3.2 Tab Set per Persona

| Tab | Reporter | Approver | Resolver | Sys Admin | Governance |
| --- | --- | --- | --- | --- | --- |
| Overview | ✓ | ✓ | ✓ | ✓ (read) | ✓ (read) |
| Timeline | ✓ (own only) | ✓ | ✓ | ✓ | ✓ |
| Investigation | — | **BLOCKED** | ✓ | — | ✓ (read-only) |
| Root Cause | — | **BLOCKED** | ✓ | — | ✓ (read-only) |
| CAPA | — | **BLOCKED** | ✓ | — | ✓ (read-only) |
| Attachments | ✓ (own) | **BLOCKED** | ✓ | — | ✓ (read-only) |
| Comments | ✓ (public) | ✓ (internal) | ✓ | ✓ | ✓ |
| Dispute | ✓ (open) | ✓ (open) | ✓ (open) | ✓ (open) | ✓ (decide) |
| History | — | ✓ | ✓ | ✓ | ✓ |
| Audit | — | **BLOCKED** | — | ✓ (own scope) | ✓ |
| Linked | — | **BLOCKED** | — | ✓ | ✓ |
| Resolution Progress | — | **BLOCKED** | ✓ | — | ✓ (read-only) |
| Escalation | — | — | ✓ | — | ✓ (read-only) |

### 3.4 Approver Queue

Route: `/approvals` (only accessible to Approver/Admin persona).

```
<ApproverQueuePage>
├── <QueueToolbar>
│   ├── <SearchInput/>
│   ├── <FilterChips/>                    ← severity, category, factory, SLA stage
│   └── <SortDropdown/>                   ← SLA criticality ▸ severity ▸ age
└── <QueueTable>
    ├── <QueueHeaderRow/>
    └── <QueueRow>                        ← severity • ref • category • location • SLA
        ├── <ClaimButton/>                ← POST /api/v1/approvals/{ref}/claim
        ├── <ApproveButton/>              ← opens <ApprovalDecisionModal/>
        └── <RejectButton/>               ← opens <RejectModal/>
```

Rows where `sla.stage === "BREACHED"` receive a `bg-red-50 ring-1 ring-red-300` treatment; `WARNING` rows get amber-50.

### 3.5 Resolver Workspace

Route: `/resolver`. Investigation workspace + RCA tab + CAPA board:

```
<ResolverWorkspacePage>
├── <AssignmentQueueTable/>               ← GET /api/v1/resolver/assignments
└── (rows click through to <IncidentDetailLayout/> filtered to Resolver tabs)

<TabInvestigation>
├── <StepDetails/>                        ← context, internal notes, ack checkbox
├── <StepFindings/>                       ← hypothesis, risk level, lessons learned
└── <StepEvidence/>                       ← upload + view evidence timeline

<TabRca>
├── <RcaMethodPicker/>                    ← 5-Why | Fishbone | Structured
├── <RcaFiveWhyForm/> | <RcaFishboneDiagram/> | <RcaStructuredForm/>
└── <LockRootCauseButton/>

<TabCapa>
├── <CapaBoardFilters/>                   ← owner, priority, due range
├── <KanbanBoard columns={[…]}>
│   ├── Open      → <CapaCard/>
│   ├── InProgress → <CapaCard/>
│   ├── Done      → <CapaCard/>
│   └── Verified  → <CapaCard/>           ← read-only, drag handle hidden (RES-09)
└── <AiSuggestionBanner/>                 ← optional, admin-gated
```

### 3.6 CAPA Kanban Board (cross-incident, future)

Route: `/capa` (cross-incident view, post-MVP).

```
<CapaBoardPage>
├── <CapaBoardFilters/>                   ← owner, priority, due range
└── <KanbanBoard columns={[…]}>
    ├── <KanbanColumn title="Open">
    │   └── <CapaCard/>
    ├── <KanbanColumn title="In Progress">
    │   └── <CapaCard/>
    ├── <KanbanColumn title="Done">
    │   └── <CapaCard/>
    └── <KanbanColumn title="Verified">
        └── <CapaCard/>                   ← locked once verified (PRD RES-09)
```

`<CapaCard>` shows owner avatar, due date, priority chip, and progress %. Drag-and-drop is optimistic via `useUpdateCapaStatus` mutation.

### 3.7 System Admin Cockpit

Route: `/admin`.

```
<AdminDashboardPage>
├── <OperationalKpiStrip/>                ← 4-up: Open / Due ≤ 24h / SLA breach / Awaiting you
├── <IncidentTrendChart/>                 ← 30-day line
├── <TwoUp>
│   ├── <SeverityMixDonut/>
│   └── <ByDepartmentBar/>
├── <ReviewDecisionsTable/>               ← top approver/resolver decisions (24 h)
├── <AiInsightsCards/>                    ← pattern / anomaly / data-quality cards
└── <RecentIncidentsFlaggedForITTable/>
```

Sibling pages: `/admin/decisions`, `/admin/insights`,
`/admin/incidents`, `/admin/users`, `/admin/factories`, `/admin/qr`,
`/admin/feature-flags`, `/admin/audit`. See `SYSTEM_ADMIN.md`.

### 3.8 Governance Dashboard

Route: `/governance`.

```
<GovernanceDashboardPage>
├── <GovernanceKpiStrip/>                 ← 6-up: Open / SLA breaches / Disputes / Identity reveals / Config changes / Notifications sent
├── <TwoUp>
│   ├── <SlaBreachTrend30d/>
│   └── <DisputesByOutcome30d/>
├── <TwoUp>
│   ├── <RecentIdentityRevealsTable/>
│   └── <RecentConfigChangesTable/>
└── <GovernanceQuickLinks/>               ← SLA / Disputes / Identity / Audit / Analytics / Notifications
```

Sub-pages: `/governance/sla`, `/governance/disputes`,
`/governance/identity-audit`, `/governance/audit-log`,
`/governance/analytics`, `/governance/notifications`. The Analytics
page hosts **12 sub-tabs** (Incident Trend, Department Performance,
Root Cause Analysis, Repeat Incidents, CAPA Report, Resolution Time,
SLA Compliance, Factory Comparison, Submission Funnel, Escalation
Register, Audit Exceptions, CAPA Effectiveness). See `GOVERNANCE.md` §8.

---

## 4. Backend API Mapping (Component → Endpoint)

> All endpoints live under `/api/v1`. The frontend Axios client attaches `Authorization: Bearer <jwt>` from the Zustand auth store. The .NET 10 backend API is **unchanged in Phase 2** — the same endpoints are reused across the new 5-role UI; what changed is which persona is allowed to call which endpoint (enforced by JWT claims server-side).

### 4.1 Auth & Persona

| React Component / Action | Method & Path | Notes |
| --- | --- | --- |
| `<AuthPage/>` login submit | `POST /api/v1/auth/demo-login` | Development-only; returns JWT + persona |
| Persona switcher (top bar) | (client-side only) | Reads roles from JWT, writes to Zustand |

### 4.2 Reporter

| React Component / Action | Method & Path |
| --- | --- |
| `<StepReview/>` → submit | `POST /api/v1/incidents` |
| `<MyReportsPage/>` list | `GET /api/v1/incidents?status=&skip=&take=` |
| `<StepAttachments/>` upload | `POST /api/v1/incidents/{ref}/evidence` (multipart) |
| `<OfflineDraftsPage/>` sync | `POST /api/v1/incidents` with `IdempotencyKey` |
| QR prefill on `/new` | `GET /r/{shortCode}` (anonymous public resolve) |
| AI Summary draft (Step 7) | `POST /api/v1/ai/incident-summary` (future) |

### 4.3 Incident Detail (cross-persona)

| Tab / Component | Method & Path |
| --- | --- |
| `<TabOverview>` | `GET /api/v1/incidents/{ref}` |
| `<TabTimeline>` + `<TabAudit>` | `GET /api/v1/governance/incidents/{ref}/timeline` |
| `<TabAttachments>` upload | `POST /api/v1/incidents/{ref}/evidence` |

### 4.4 Approver

| Component / Action | Method & Path |
| --- | --- |
| `<ApproverQueuePage>` list | `GET /api/v1/approvals/pending` |
| `<QueueRow>` claim button | `POST /api/v1/approvals/{ref}/claim` |
| `<ApprovalDecisionModal>` approve | `POST /api/v1/approvals/{ref}/approve` (body: `{ resolverId, handoffNote }`) |
| `<RejectModal>` reject | `POST /api/v1/approvals/{ref}/reject` (body: `{ reason }`) |
| `<ApproverDecisionsPage>` | `GET /api/v1/approvals/decisions` |

> **Server-side guard.** Calls to `ResolversController` from the Approver
> persona return `403`. The frontend renders the Approver block card
> (§3.3.1) on the client side. The backend independently logs the
> failed authorization.

### 4.5 Resolver

| Component / Action | Method & Path |
| --- | --- |
| `<ResolverWorkspacePage>` list | `GET /api/v1/resolver/assignments` |
| Resolver detail | `GET /api/v1/resolver/assignments/{ref}` |
| `<TabInvestigation>` save | `PUT /api/v1/resolver/assignments/{ref}/investigation` |
| `<TabCapa>` create card | `POST /api/v1/resolver/assignments/{ref}/corrective-actions` |
| `<TabCapa>` move card | `PATCH /api/v1/resolver/assignments/{ref}/corrective-actions/{actionId}` |
| `<TabRca>` submit | `POST /api/v1/resolver/assignments/{ref}/rca` |
| `<TabResolutionProgress>` update | `POST /api/v1/resolver/assignments/{ref}/progress` |
| Resolve action | `POST /api/v1/resolver/assignments/{ref}/resolve` |
| Escalate action | `POST /api/v1/resolver/assignments/{ref}/escalate` |

### 4.6 Governance

| Component / Action | Method & Path |
| --- | --- |
| KPI strip | `GET /api/v1/governance/counters` |
| SLA Monitor | `GET /api/v1/governance/sla/breaches` |
| SLA Policies | `GET / PUT /api/v1/governance/sla/policies` |
| Close breach | `POST /api/v1/governance/sla/breaches/{id}/close` |
| Disputes list | `GET /api/v1/governance/disputes` |
| Dispute decision | `POST /api/v1/governance/disputes/{id}/decision` |
| Identity audit | `GET /api/v1/governance/identity-audit` |
| Identity protection settings | `GET / PUT /api/v1/governance/identity-settings` |
| Configuration audit log | `GET /api/v1/governance/audit-log` |
| Analytics per tab | `GET /api/v1/governance/analytics/{reportKey}` |
| Notifications | `GET / POST /api/v1/governance/notifications` |
| Resend / retract | `POST /api/v1/governance/notifications/{id}/resend` \| `retract` |

### 4.7 System Admin

| Component / Action | Method & Path |
| --- | --- |
| Operational counters | `GET /api/v1/governance/counters` |
| Trend chart | `GET /api/v1/reports/incident-trend?days=30` |
| By-department | `GET /api/v1/admin/departments/summary` |
| Decisions review | `GET /api/v1/admin/decisions` |
| AI insights | `GET /api/v1/admin/insights` |
| Insight decision | `POST /api/v1/admin/insights/{id}/decision` |
| Flagged incidents | `GET /api/v1/admin/incidents?flagFor=IT` |
| Flag review | `POST /api/v1/admin/incidents/{ref}/flag-review` |
| Users list | `GET /api/v1/admin/users` |
| Deactivate (dual-control) | `POST /api/v1/admin/users/{userId}/deactivate` |
| Factories list / create / update | `GET/POST/PUT /api/v1/admin/factories(/{id})` |
| Lines list / create / update | `GET/POST/PUT /api/v1/admin/lines(/{id})` |
| QR label generate | `POST /api/v1/admin/assets/{id}/qr` |
| Feature flags | `GET / PUT /api/v1/admin/feature-flags` |
| Export buttons | `GET /api/v1/reports/export?reportKey=&format=&fromUtc=&toUtc=` |
| Dashboard summary | `GET /api/v1/incidents/dashboard-summary` |

### 4.8 Notifications (background, not driven by route)

- SignalR client subscribes to `/hubs/notifications` for live toasts. The frontend listens to `notification.received` events and surfaces a `<Toast/>` queue.
- Governance also listens for `identity:unauthorized_attempt` events (spike detection on >3 attempts / 10 min from the same actor) and surfaces them on `/governance/identity-audit`.

---

## 5. State Management Plan

### 5.1 Zustand (client / UI state)

Single root store `useAppStore` composed of slices:

| Slice | Responsibility |
| --- | --- |
| `authSlice` | JWT token, decoded claims, active persona, login/logout actions |
| `personaSlice` | Current active role (Reporter / Approver / Resolver / Governance / Admin). Driving the sidebar, RoleGuard, and tab visibility matrix (§3.3.2). |
| `offlineSlice` | Drafts queue (IndexedDB-backed), `isOnline`, pendingSyncCount |
| `uiSlice` | Sidebar collapsed, toasts queue, active filters |

Why Zustand: zero-boilerplate, granular subscriptions (no provider boilerplate), excellent with React 19's `use` and `useSyncExternalStore`.

**Example slicing:**
```ts
useAppStore.getState().persona.setActive('Approver');
const drafts = useAppStore(s => s.offline.drafts);
const allowedTabs = useAppStore(s => s.persona.active).allowedIncidentTabs;
```

### 5.2 TanStack Query (server state)

Every API call lives behind a typed query/mutation hook colocated with its feature slice. Caching rules:

| Concern | Setting | Rationale |
| --- | --- | --- |
| Queue list / counters | `staleTime: 30_000` | Real-time-ish but reduce chatter |
| Incident detail | `staleTime: 60_000`, invalidate on `incident:updated` | SLA clocks tick from server time |
| Timeline | `staleTime: Infinity`, manual invalidate | Append-only audit trail |
| Mutations (claim/approve/reject/etc.) | `onSuccess → invalidate queries` by `['incident', ref]` and `['approvals', 'pending']` |
| Analytics (governance) | `staleTime: 5 * 60_000` | Heavy aggregations |

Devtools: `<ReactQueryDevtools initialIsOpen={false} />` mounted only in Development.

### 5.3 Local form state

- `react-hook-form` per wizard step (8 steps now).
- `zod` schemas co-located with the form component for runtime validation that mirrors server expectations.

### 5.4 Persistence (offline drafts)

- IndexedDB via lightweight wrapper (no IndexedDB raw) for offline drafts.
- Each draft carries a client-generated `payloadHash` (idempotency key) to honor PRD REP-04.
- A Web Worker (`draftsSync.worker.ts`) drains the queue whenever `navigator.onLine` flips to true.

---

## 6. Theming, Styling & Component Library

- **TailwindCSS v4** with the new `@theme` directive; tokens defined in `src/index.css`.
- **Design-system primitives** under `src/components/ui/`:
  - `Button`, `Input`, `Select`, `Combobox`, `Checkbox`, `RadioGroup`,
    `Tabs`, `Dialog`, `Drawer`, `Tooltip`, `Toast`, `Badge`, `Pill`,
    `Avatar`, `Skeleton`, `EmptyState`, `DiffViewer` (audit log),
    `FunnelChart`, `RadarChart`, `ParetoChart`.
- All buttons / inputs expose `variant`, `size`, `isLoading`, `leftIcon`, `rightIcon`. Severity and SLA color tokens are centralized (`sev.info`, `sev.warning`, `sev.critical`, `sla.healthy|warning|critical|breached`).
- Icons: `lucide-react`.
- Class merging: `clsx` + `tailwind-merge` via a `cn()` helper.

---

## 7. Folder Structure

```
src/Frontend/
├── FRONTEND_ARCHITECTURE.md          ← this file
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
└── src/
    ├── app/
    │   ├── routes.ts                 ← central route table (5-role aware)
    │   ├── providers.tsx             ← QueryClientProvider + ToastProvider
    │   └── Root.tsx                  ← <Outlet/> wrapper
    ├── components/
    │   └── ui/                       ← design-system primitives
    ├── features/
    │   ├── auth/                     ← LoginPage + useAuth + authApi
    │   ├── incidents/
    │   │   ├── pages/                ← Wizard (8-step), List, Detail
    │   │   ├── components/           ← StepGeneralInfo, TabOverview, etc.
    │   │   ├── api/                  ← incidents.api.ts (typed fetchers)
    │   │   └── hooks/                ← useIncidents, useCreateIncident, etc.
    │   ├── approvals/                ← ApproverQueue, ApprovalDecisionModal, DecisionsPage
    │   ├── resolver/                 ← ResolverWorkspace, TabInvestigation (3 sub-steps), TabRca (5-Why/Fishbone/Structured), TabCapa, TabResolutionProgress
    │   ├── capa/                     ← Kanban board + CapaCard
    │   ├── governance/               ← Dashboard, KPI tiles, SlaPage, Disputes, IdentityAudit, AuditLog, Analytics (12 sub-tabs), Notifications
    │   ├── admin/                    ← AdminDashboard, Decisions, Insights, Incidents (IT flag queue), Users, Factories, Qr, FeatureFlags
    │   ├── qr/                       ← QrResolvePage (anonymous shortcode resolve)
    │   └── disputes/                 ← TabDispute (any persona can open)
    ├── services/
    │   ├── http.ts                   ← Axios instance with interceptors
    │   └── signalr.ts                ← SignalR client bootstrap
    └── store/
        ├── index.ts                  ← createStore (Zustand)
        ├── slices/
        │   ├── auth.slice.ts
        │   ├── persona.slice.ts
        │   ├── offline.slice.ts
        │   └── ui.slice.ts
        └── middleware/
            └── persist.ts           ← localStorage hydration
```

---

## 8. Routing Plan (React Router v6)

### 8.1 Auth & Persona Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/login` | `AuthPage` | redirect if logged in |
| `/` | `AppShell > HomePage` | `RequireAuth` |
| `/new` | `AppShell > ReporterWizard` | `RequireAuth` + any persona |
| `/reports` | `AppShell > MyReportsPage` | `RequireAuth` |
| `/drafts` | `AppShell > OfflineDraftsPage` | `RequireAuth` |

### 8.2 Approver Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/approvals` | `AppShell > ApproverQueuePage` | `RequireAuth` + role ∈ {Approver, Administrator} |
| `/decisions` | `AppShell > ApproverDecisionsPage` | `RequireAuth` + role ∈ {Approver, Administrator} |

### 8.3 Resolver Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/resolver` | `AppShell > ResolverWorkspacePage` | `RequireAuth` + role ∈ {Resolver, Administrator} |

### 8.4 Incident Detail Tabs — Persona × Tab Matrix

| Path | Tab | Reporter | Approver | Resolver | Sys Admin | Governance |
| --- | --- | --- | --- | --- | --- | --- |
| `/incidents/:ref/overview` | Overview | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/incidents/:ref/timeline` | Timeline | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/incidents/:ref/investigation` | Investigation | — | **BLOCKED** | ✓ | — | ✓ (read) |
| `/incidents/:ref/rca` | Root Cause | — | **BLOCKED** | ✓ | — | ✓ (read) |
| `/incidents/:ref/capa` | CAPA | — | **BLOCKED** | ✓ | — | ✓ (read) |
| `/incidents/:ref/attachments` | Attachments | ✓ (own uploads) | **BLOCKED** | ✓ | — | ✓ (read) |
| `/incidents/:ref/comments` | Comments | ✓ (public) | ✓ | ✓ | ✓ | ✓ |
| `/incidents/:ref/dispute` | Dispute | ✓ (open) | ✓ (open) | ✓ (open) | ✓ (open) | ✓ (decide) |
| `/incidents/:ref/history` | History | — | ✓ | ✓ | ✓ | ✓ |
| `/incidents/:ref/audit` | Audit | — | **BLOCKED** | — | ✓ (own scope) | ✓ |
| `/incidents/:ref/linked` | Linked | — | **BLOCKED** | — | ✓ | ✓ |
| `/incidents/:ref/resolution-progress` | Resolution Progress | — | **BLOCKED** | ✓ | — | ✓ (read) |
| `/incidents/:ref/escalation` | Escalation | — | — | ✓ | — | ✓ (read) |

**BLOCKED** = Approver block card (§3.3.1) renders in the outlet; backend returns `403` and writes `identity_access_audit` (`role_insufficient`).

### 8.5 System Admin Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/admin` | `AppShell > AdminDashboardPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/decisions` | `AppShell > AdminDecisionsPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/insights` | `AppShell > AdminInsightsPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/incidents` | `AppShell > AdminIncidentsPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/users` | `AppShell > AdminUsersPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/factories` | `AppShell > AdminFactoriesPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/qr` | `AppShell > AdminQrLabelsPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/feature-flags` | `AppShell > AdminFeatureFlagsPage` | `RequireAuth` + role ∈ {Administrator} |
| `/admin/audit` | `AppShell > AdminAuditLogPage` | `RequireAuth` + role ∈ {Administrator} |

### 8.6 Governance Routes

| Path | Component | Guard |
| --- | --- | --- |
| `/governance` | `AppShell > GovernanceDashboardPage` | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/sla` | `AppShell > GovernanceSlaPage` | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/disputes` | `AppShell > GovernanceDisputesPage` | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/identity-audit` | `AppShell > GovernanceIdentityAuditPage` | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/audit-log` | `AppShell > GovernanceAuditLogPage` | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/analytics` | `AppShell > GovernanceAnalyticsPage` (12 sub-tabs) | `RequireAuth` + role ∈ {Governance, Administrator} |
| `/governance/notifications` | `AppShell > GovernanceNotificationsPage` | `RequireAuth` + role ∈ {Governance, Administrator} |

### 8.7 Catch-All

| Path | Component | Guard |
| --- | --- | --- |
| `*` | `NotFoundPage` | — |

Guards are tiny components reading persona from Zustand; route definitions live in `app/routes.ts`. The `allowedIncidentTabs` map (one entry per persona) lives in `persona.slice.ts` so the IncidentDetailLayout can filter the TabBar at render time without leaking denied routes into the DOM.

---

## 9. Security, Privacy, and Compliance Touchpoints

- All requests attach `Authorization: Bearer <jwt>` from Zustand.
- 401 → auto-redirect to `/login` after clearing token.
- 403 from `AuthController` on `demo-login` outside Development is rendered as a clear `<Alert/>` on the login screen.
- **403 from Resolver / Investigation / RCA / CAPA endpoints when called by Approver** is rendered as the **Approver block card** (§3.3.1) and the failure is logged in `identity_access_audit` server-side.
- Confidential reporter identity is hidden by default in `<TabOverview/>`; "Reveal" requires reason capture and posts to `identity_access_audit` (future endpoint: `POST /api/v1/identity-reveals`).
- Audit-critical mutations show a confirm dialog and disable the action until the user acknowledges.
- Dual-control for `POST /api/v1/admin/users/{userId}/deactivate` requires the admin to type the target user's display name AND provide a second-admin password.

---

## 10. Performance & DX Targets

- Initial JS budget: ≤ 200 KB gzipped for `/login`, ≤ 320 KB for `/governance` (heavy due to 12 analytics sub-tabs; route-lazy).
- Code splitting: each feature slice is route-lazy.
- ESLint flat config + Prettier + TypeScript strict mode + `noUncheckedIndexedAccess`.
- Conventional commits; PRs run `tsc --noEmit`, ESLint, Vitest, and Playwright smoke.

---

## 11. Open Items / Future Phases

- Real-time SLA clocks (WebSocket via SignalR) — Phase 4.
- Report exports (CSV/PDF) wiring — Phase 4.
- AI-assisted suggestions (PRD §15.4 / §17) — gated behind admin toggle and human validation.
- Multi-language i18n (Bangla-first) — Phase 4 hook-up.
- E2E Playwright suite covering the happy paths described in §8 of the PRD (now including 8-step wizard, RCA methods, dispute lifecycle, identity audit, config audit log).
- Cross-incident CAPA board (`/capa`) — post-MVP.

---

**Document ends.** For deviations or clarifications, raise via PR labeled `architecture`.