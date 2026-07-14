import { Eye } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState } from '@/components/ui';
import { useIncident } from '@/features/incidents/hooks/useIncidents';
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_TONE,
  INCIDENT_STATUS_LABELS,
  INCIDENT_STATUS_TONE,
} from '@/lib/enums';

/**
 * PRD §11 — Incident Overview tab. Pulls GET /api/v1/incidents/{ref}.
 */
export function TabOverview() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useIncident(ref);

  if (isLoading) {
    return (
      <Card>
        <CardBody>
          <LoadingState label="Loading incident…" />
        </CardBody>
      </Card>
    );
  }
  if (error) {
    return (
      <Card>
        <CardBody>
          <ErrorState message={(error as Error).message || 'Failed to load incident.'} />
        </CardBody>
      </Card>
    );
  }
  if (!data) return null;

  const rows: { label: string; value: React.ReactNode }[] = [
    { label: 'Reference',    value: <span className="font-mono text-xs">{data.reference}</span> },
    { label: 'Category',     value: CATEGORY_LABELS[data.category as number] ?? '—' },
    { label: 'Severity',     value: <Badge tone={SEVERITY_TONE[data.severity as number] ?? 'info'}>{SEVERITY_LABELS[data.severity as number] ?? '—'}</Badge> },
    { label: 'Status',       value: <Badge tone={INCIDENT_STATUS_TONE[data.status as number] ?? 'neutral'}>{INCIDENT_STATUS_LABELS[data.status as number] ?? '—'}</Badge> },
    { label: 'Factory ID',   value: <span className="font-mono text-xs">{data.factoryId}</span> },
    { label: 'Confidential', value: data.isConfidential ? <Badge tone="warning">Yes — hidden by default</Badge> : <Badge tone="success">No</Badge> },
    { label: 'Observed at',  value: new Date(data.observedAtUtc).toLocaleString() },
    { label: 'Submitted at', value: new Date(data.submittedAtUtc).toLocaleString() },
  ];

  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <Eye className="h-4 w-4 text-slate-500" />
        <h2 className="text-sm font-semibold text-slate-900">Overview</h2>
      </CardHeader>
      <CardBody className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map((r) => (
            <div key={r.label} className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{r.label}</p>
              <p className="mt-1 text-sm text-slate-900">{r.value}</p>
            </div>
          ))}
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Description</p>
          <p className="mt-1 whitespace-pre-wrap rounded-md border border-slate-100 bg-white px-3 py-2 text-sm text-slate-800">
            {data.description || <span className="italic text-slate-400">No description provided.</span>}
          </p>
        </div>
        {data.isConfidential ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Confidential report — reporter identity is hidden by default per PRD §15.3. Authorized
            identity access requires reason capture and is logged to <code>identity_access_audit</code>.
          </p>
        ) : null}
      </CardBody>
    </Card>
  );
}