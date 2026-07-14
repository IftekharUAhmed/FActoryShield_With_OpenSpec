import { useParams } from 'react-router-dom';
import { History as HistoryIcon } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState } from '@/components/ui';
import { useIncidentTimeline } from '@/features/incidents/hooks/useIncidents';
import { TIMELINE_EVENT_LABELS } from '@/lib/enums';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

/**
 * PRD §9.3 — History tab is a quick-scan view derived from the immutable
 * audit timeline (state-change events only). We filter the same timeline
 * endpoint that powers TabTimeline / TabAudit and surface only events that
 * represent an incident state transition.
 */
const STATE_TRANSITION_EVENTS = new Set<number>([
  3,  // ApprovalClaimed
  4,  // ApprovalApproved
  5,  // ApprovalRejected
  6,  // RequestInfoSent
  9,  // IncidentEscalated
  10, // ResolverAssigned
  12, // RootCauseSet
  16, // IncidentResolved
  17, // CloseApprovalRequested
  18, // IncidentClosed
  19, // IncidentReopened
  8,  // IncidentReclassified
]);

export function TabHistory() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useIncidentTimeline(ref);

  const transitions = (data ?? []).filter((e) => STATE_TRANSITION_EVENTS.has(e.eventType));

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HistoryIcon className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">History</h2>
        </div>
        <Badge tone="info">Client-derived from timeline</Badge>
      </CardHeader>
      <CardBody className="p-0">
        {error ? (
          isForbidden(error) ? (
            <div className="p-4">
              <AccessRestrictedState tabLabel="History" />
            </div>
          ) : (
            <div className="p-4">
              <ErrorState message={(error as Error).message || 'Failed to load history.'} />
            </div>
          )
        ) : isLoading ? (
          <LoadingState label="Loading history…" />
        ) : transitions.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">No state transitions yet.</p>
        ) : (
          <ol className="divide-y divide-slate-100">
            {transitions.map((evt) => (
              <li key={evt.id} className="flex items-start gap-3 px-5 py-3">
                <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">
                    {TIMELINE_EVENT_LABELS[evt.eventType as number] ?? 'Event'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(evt.occurredAtUtc).toLocaleString()}
                    {evt.actorId ? ` · actor ${evt.actorId.slice(0, 8)}` : ''}
                  </p>
                  {evt.summary ? <p className="mt-1 text-sm text-slate-700">{evt.summary}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}