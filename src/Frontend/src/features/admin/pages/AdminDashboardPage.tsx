import {
  BarChart3,
  ShieldAlert,
  ListChecks,
  ScanLine,
  Users,
  Factory,
  QrCode,
  Settings2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardBody, CardHeader } from '@/components/ui';
import { PersonaPill } from '@/features/shell/components/PersonaPill';
import { useAppStore } from '@/store';

/**
 * System Admin landing page. Visible to `Administrator` (and to a future
 * dedicated `SystemAdmin` persona).
 *
 * Per SYSTEM_ADMIN.md §3 the home is an IT-operations cockpit: a greeting
 * strip, an Operations KPI strip placeholder, plus quick-link tiles to
 * each admin sub-page. Real data is wired in Phase 2+. This Phase 1 cut
 * establishes the route skeleton + navigation contract.
 */
export function AdminDashboardPage() {
  const user = useAppStore((s) => s.auth.user);

  const tiles = [
    { to: '/admin/decisions',    label: 'Review decisions',    icon: ListChecks,    blurb: 'Top approver / resolver decisions across the org.' },
    { to: '/admin/insights',     label: 'AI insights',         icon: ShieldAlert,   blurb: 'Pattern, anomaly, and data-quality signals.' },
    { to: '/admin/incidents',    label: 'Incidents for IT',    icon: ScanLine,      blurb: 'Items flagged for IT review.' },
    { to: '/admin/users',        label: 'Users & roles',       icon: Users,         blurb: 'Manage users, deactivate (dual-control), MFA reset.' },
    { to: '/admin/factories',    label: 'Factories & lines',   icon: Factory,       blurb: 'Factory, department, line, area, machine hierarchy.' },
    { to: '/admin/qr',           label: 'QR labels',           icon: QrCode,        blurb: 'Generate and print machine QR label sheets.' },
    { to: '/admin/feature-flags',label: 'Feature flags',       icon: Settings2,     blurb: 'Platform toggles with audit-logged changes.' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              System Admin
            </p>
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
              {user?.displayName ?? 'Administrator'}
            </h1>
            <p className="text-[13px] text-slate-500">
              Cross-factory incident cockpit, decision review, AI insights and IT operations.
            </p>
          </div>
          <PersonaPill persona="SystemAdmin" />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-slate-500" />
            <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
              Operational KPIs
            </h2>
          </div>
        </CardHeader>
        <CardBody>
          <p className="text-sm text-slate-500">
            KPI strip wires up in the next phase (Open · Due ≤ 24h · SLA breach · Awaiting review).
          </p>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tiles.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="group flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-brand-400 hover:shadow-md"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <t.icon className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-1">
              <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
                {t.label}
              </h3>
              <p className="text-[12.5px] leading-relaxed text-slate-600">{t.blurb}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default AdminDashboardPage;
