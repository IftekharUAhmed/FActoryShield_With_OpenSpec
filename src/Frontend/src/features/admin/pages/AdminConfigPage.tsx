import {
  Card,
  CardBody,
  CardHeader,
  Badge,
  LoadingState,
  ErrorState,
  EmptyState,
  cn,
} from '@/components/ui';
import {
  Users,
  Building2,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';
import { useAdminUsers, useAdminFactories } from '@/features/admin/hooks/useAdmin';
import type { AdminUserSummary, AdminFactorySummary } from '@/features/admin/api/admin.api';

/**
 * Administration Panel (MVP) — functional data tables wired live to:
 *   • GET /api/v1/admin/users      → Users Table
 *   • GET /api/v1/admin/factories  → Factories Table
 *
 * Per FRONTEND_ARCHITECTURE §4.7, both endpoints sit behind the Administrator
 * role at the controller level (`[Authorize(Roles = Administrator)]`) and at
 * the route guard (`/admin` requires persona === 'Administrator'). The UI here
 * is therefore informational-only for v1: it renders a clean, scannable view
 * of identity + factory inventory, with the dual-control write paths
 * (deactivate user, create factory) wired through CoSigner-validated
 * endpoints in subsequent milestones.
 *
 * Every value in the tables comes from the backend — there are no static
 * placeholders or mock rows. Loading and error states are first-class so the
 * page degrades gracefully during outages.
 */
export function AdminConfigPage() {
  const usersQuery = useAdminUsers({ take: 50 });
  const factoriesQuery = useAdminFactories({ includeInactive: true });

  const totalUsers = usersQuery.data?.length ?? 0;
  const activeUsers = usersQuery.data?.filter((u) => u.isActive).length ?? 0;
  const inactiveUsers = totalUsers - activeUsers;
  const totalFactories = factoriesQuery.data?.length ?? 0;
  const activeFactories = factoriesQuery.data?.filter((f) => f.isActive).length ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Administration</h1>
          <p className="mt-1 text-sm text-slate-500">
            Identity, factories, and configuration surfaces. Every write is dual-controlled and
            audited (PRD GOV-09, §10.4).
          </p>
        </div>
        <Badge tone="warning">
          <ShieldAlert className="h-3 w-3" /> Dual-control required for writes
        </Badge>
      </header>

      {/* === KPI STRIP ====================================================== */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          icon={Users}
          label="Users"
          value={usersQuery.isLoading ? '—' : totalUsers.toLocaleString()}
          tone="info"
        />
        <Stat
          icon={CheckCircle2}
          label="Active users"
          value={usersQuery.isLoading ? '—' : activeUsers.toLocaleString()}
          tone="success"
        />
        <Stat
          icon={XCircle}
          label="Inactive users"
          value={usersQuery.isLoading ? '—' : inactiveUsers.toLocaleString()}
          tone="danger"
        />
        <Stat
          icon={Building2}
          label="Factories"
          value={factoriesQuery.isLoading ? '—' : `${activeFactories} / ${totalFactories}`}
          tone="info"
        />
      </section>

      {/* === USERS TABLE ==================================================== */}
      <section>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Users</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live from <code className="rounded bg-slate-100 px-1">GET /api/v1/admin/users</code>.
                  All writes require a co-signer (PRD §11).
                </p>
              </div>
            </div>
            <Badge tone="info">{totalUsers.toLocaleString()} records</Badge>
          </CardHeader>
          <CardBody>
            {usersQuery.isLoading ? (
              <UsersTableSkeleton />
            ) : usersQuery.isError ? (
              <ErrorState
                message={
                  (usersQuery.error as Error)?.message ?? 'Failed to load users from the admin service.'
                }
              />
            ) : !usersQuery.data || usersQuery.data.length === 0 ? (
              <EmptyState
                title="No users yet"
                description="When users are provisioned through the auth service, they will appear here."
              />
            ) : (
              <UsersTable users={usersQuery.data} />
            )}
          </CardBody>
        </Card>
      </section>

      {/* === FACTORIES TABLE ================================================ */}
      <section>
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200">
                <Building2 className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Factories</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Live from <code className="rounded bg-slate-100 px-1">GET /api/v1/admin/factories</code>.
                  Update endpoints are dual-controlled.
                </p>
              </div>
            </div>
            <Badge tone="info">{totalFactories.toLocaleString()} records</Badge>
          </CardHeader>
          <CardBody>
            {factoriesQuery.isLoading ? (
              <FactoriesTableSkeleton />
            ) : factoriesQuery.isError ? (
              <ErrorState
                message={
                  (factoriesQuery.error as Error)?.message ?? 'Failed to load factories from the admin service.'
                }
              />
            ) : !factoriesQuery.data || factoriesQuery.data.length === 0 ? (
              <EmptyState
                title="No factories configured"
                description="Provision a factory to start routing incidents into a tenant."
              />
            ) : (
              <FactoriesTable factories={factoriesQuery.data} />
            )}
          </CardBody>
        </Card>
      </section>

      {/* === ENDPOINT REFERENCE ============================================= */}
      <section>
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900">Available admin endpoints</h2>
          </CardHeader>
          <CardBody>
            <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
              <li className="rounded-md border border-slate-200 p-3">
                Users · GET /api/v1/admin/users
              </li>
              <li className="rounded-md border border-slate-200 p-3">
                Roles · GET /api/v1/admin/roles
              </li>
              <li className="rounded-md border border-slate-200 p-3">
                Factories · GET/POST/PUT /api/v1/admin/factories/&#123;id&#125;
              </li>
              <li className="rounded-md border border-slate-200 p-3">
                Lines · GET/POST/PUT /api/v1/admin/lines/&#123;id&#125;
              </li>
              <li className="rounded-md border border-slate-200 p-3">
                QR labels · POST /api/v1/admin/assets/&#123;id&#125;/qr
              </li>
              <li className="rounded-md border border-slate-200 p-3">
                User deactivation · POST /api/v1/admin/users/&#123;userId&#125;/deactivate
                (dual-control)
              </li>
            </ul>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Sub-components
 * ------------------------------------------------------------------ */

function Stat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  tone: 'info' | 'success' | 'danger' | 'warning';
}) {
  const ring: Record<typeof tone, string> = {
    info: 'bg-sky-50 text-sky-700 ring-sky-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    danger: 'bg-red-50 text-red-700 ring-red-200',
    warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  };
  return (
    <Card>
      <CardBody className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-semibold text-slate-900">{value}</p>
        </div>
        <span className={cn('flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset', ring[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </CardBody>
    </Card>
  );
}

function UsersTable({ users }: { users: AdminUserSummary[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <Th>Name</Th>
            <Th>Username</Th>
            <Th>Email</Th>
            <Th>Roles</Th>
            <Th align="right">Status</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-slate-50">
              <Td>
                <span className="font-medium text-slate-900">
                  {u.displayName ?? u.username ?? <span className="italic text-slate-400">Unnamed</span>}
                </span>
              </Td>
              <Td>
                <span className="font-mono text-xs text-slate-700">{u.username ?? '—'}</span>
              </Td>
              <Td>
                <span className="text-slate-700">{u.email ?? '—'}</span>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1">
                  {u.roles.length === 0 ? (
                    <span className="italic text-slate-400">No roles</span>
                  ) : (
                    u.roles.map((r) => (
                      <Badge key={r} tone="info">
                        {r}
                      </Badge>
                    ))
                  )}
                </div>
              </Td>
              <Td align="right">
                {u.isActive ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </Badge>
                ) : (
                  <Badge tone="danger">
                    <XCircle className="h-3 w-3" /> Inactive
                  </Badge>
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FactoriesTable({ factories }: { factories: AdminFactorySummary[] }) {
  if (!factories) return null;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50">
          <tr>
            <Th>Code</Th>
            <Th>Name</Th>
            <Th>Timezone</Th>
            <Th>Created</Th>
            <Th>Updated</Th>
            <Th align="right">Status</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {factories.map((f) => (
            <tr key={f.id} className="hover:bg-slate-50">
              <Td>
                <span className="font-mono text-xs font-medium text-slate-900">{f.code}</span>
              </Td>
              <Td>
                <span className="font-medium text-slate-900">{f.name}</span>
              </Td>
              <Td>
                <span className="text-slate-700">{f.timezone ?? '—'}</span>
              </Td>
              <Td>
                <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                  <Clock className="h-3 w-3" />
                  {new Date(f.createdAtUtc).toLocaleDateString()}
                </span>
              </Td>
              <Td>
                <span className="text-xs text-slate-600">
                  {new Date(f.updatedAtUtc).toLocaleDateString()}
                </span>
              </Td>
              <Td align="right">
                {f.isActive ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </Badge>
                ) : (
                  <Badge tone="danger">
                    <XCircle className="h-3 w-3" /> Inactive
                  </Badge>
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, align }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <td className={cn('px-3 py-2 align-middle', align === 'right' ? 'text-right' : 'text-left')}>
      {children}
    </td>
  );
}

function UsersTableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-4 flex-1 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
        </div>
      ))}
      <LoadingState className="py-4" label="Loading users…" />
    </div>
  );
}

function FactoriesTableSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
        </div>
      ))}
      <LoadingState className="py-4" label="Loading factories…" />
    </div>
  );
}