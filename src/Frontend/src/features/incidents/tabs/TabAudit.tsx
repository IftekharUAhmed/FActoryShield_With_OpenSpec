import { useParams } from 'react-router-dom';
import { ShieldCheck, Download } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, LoadingState, ErrorState } from '@/components/ui';
import { useIncidentTimeline } from '@/features/incidents/hooks/useIncidents';
import { TIMELINE_EVENT_LABELS } from '@/lib/enums';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

/**
 * PRD GOV-01 / GOV-02 — governance-only immutable audit view.
 * Backed by the same append-only timeline endpoint; the audit tab surfaces
 * every lifecycle event with full metadata (actor, before/after, related entity).
 */
export function TabAudit() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useIncidentTimeline(ref);

  const exportJson = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `audit-${ref ?? 'incident'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Audit log</h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="success">GOV-02 · insert-only</Badge>
          <Button size="sm" variant="secondary" leftIcon={<Download className="h-3.5 w-3.5" />} onClick={exportJson} disabled={!data?.length}>
            Export JSON
          </Button>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        {error ? (
          isForbidden(error) ? (
            <div className="p-4">
              <AccessRestrictedState tabLabel="Audit" />
            </div>
          ) : (
            <div className="p-4">
              <ErrorState message={(error as Error).message || 'Failed to load audit log.'} />
            </div>
          )
        ) : isLoading ? (
          <LoadingState label="Loading audit log…" />
        ) : !data || data.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">No audit events recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="px-3 py-2">Event</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Occurred</th>
                  <th className="px-3 py-2">Before → After</th>
                  <th className="px-3 py-2">Related entity</th>
                  <th className="px-3 py-2">Summary</th>
                </tr>
              </thead>
              <tbody>
                {data.map((evt) => (
                  <tr key={evt.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2 text-slate-800">{TIMELINE_EVENT_LABELS[evt.eventType as number] ?? '—'}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{evt.actorId ?? 'system'}</td>
                    <td className="px-3 py-2 text-slate-600">{new Date(evt.occurredAtUtc).toLocaleString()}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                      {evt.beforeState ?? '—'} → {evt.afterState ?? '—'}
                    </td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
                      {evt.relatedEntityId ? evt.relatedEntityId.slice(0, 8) : '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{evt.summary ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}