import { useParams } from 'react-router-dom';
import { Clock, History as HistoryIcon } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, LoadingState, ErrorState } from '@/components/ui';
import { useIncidentTimeline } from '@/features/incidents/hooks/useIncidents';
import { TIMELINE_EVENT_LABELS } from '@/lib/enums';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

const TONE_BY_EVENT_KIND: Record<string, 'info' | 'success' | 'warning' | 'danger' | 'neutral'> = {
  IncidentCreated: 'info',
  ApprovalClaimed: 'info',
  ApprovalApproved: 'success',
  ApprovalRejected: 'danger',
  IncidentEscalated: 'danger',
  IncidentResolved: 'success',
  IncidentClosed: 'success',
  IncidentReopened: 'warning',
  InvestigationSaved: 'info',
  CorrectiveActionCreated: 'info',
  CorrectiveActionStatusChanged: 'info',
  ResolverAssigned: 'info',
  EvidenceUploaded: 'neutral',
  EvidenceValidated: 'success',
  RootCauseSet: 'info',
  CloseApprovalRequested: 'warning',
  RequestInfoSent: 'warning',
  ReporterClarified: 'info',
  IdentityViewed: 'warning',
  ConfigChanged: 'neutral',
  CommentAdded: 'neutral',
  OfflineSynced: 'info',
  IncidentReclassified: 'warning',
};

function describeEvent(eventType: number, summary: string | null): string {
  if (summary && summary.trim().length > 0) return summary;
  return TIMELINE_EVENT_LABELS[eventType] ?? 'Lifecycle event';
}

/**
 * PRD GOV-01 — chronological lifecycle events.
 * Source: `GET /api/v1/governance/incidents/{ref}/timeline`.
 * The timeline is append-only and cached with staleTime=Infinity per architecture §5.2.
 */
export function TabTimeline() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useIncidentTimeline(ref);

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Timeline</h2>
        </div>
        <Badge tone="info">Append-only audit trail</Badge>
      </CardHeader>
      <CardBody className="p-0">
        {error ? (
          isForbidden(error) ? (
            <div className="p-4">
              <AccessRestrictedState tabLabel="Timeline" />
            </div>
          ) : (
            <div className="p-4">
              <ErrorState message={(error as Error).message || 'Failed to load timeline.'} />
            </div>
          )
        ) : isLoading ? (
          <LoadingState label="Loading timeline…" />
        ) : !data || data.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-slate-500">
            <HistoryIcon className="h-8 w-8 text-slate-300" />
            <p>No timeline events have been recorded for this incident yet.</p>
          </div>
        ) : (
          <ol className="divide-y divide-slate-100">
            {data.map((evt) => {
              const eventName = TIMELINE_EVENT_LABELS[evt.eventType as number] ?? 'Event';
              const tone = TONE_BY_EVENT_KIND[eventName] ?? 'neutral';
              return (
                <li key={evt.id} className="flex items-start gap-3 px-5 py-3">
                  <span className="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-slate-300" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={tone}>{eventName}</Badge>
                      <span className="text-xs text-slate-500">
                        {new Date(evt.occurredAtUtc).toLocaleString()}
                      </span>
                      {evt.actorId ? (
                        <span className="font-mono text-[11px] text-slate-400">
                          actor · {evt.actorId.slice(0, 8)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{describeEvent(evt.eventType, evt.summary)}</p>
                    {(evt.beforeState || evt.afterState) ? (
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        {evt.beforeState ? `${evt.beforeState} → ` : ''}{evt.afterState ?? ''}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}