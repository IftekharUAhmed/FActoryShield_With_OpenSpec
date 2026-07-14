/**
 * Wire contract shared by the `notification.received` SignalR event and the
 * Zustand notification store. Mirrors the strongly-typed payload produced by
 * the server's `INotificationBroadcaster`.
 *
 * Every field is read straight from the backend push — there are no static
 * values, no demo data, no fabricated ids. If the server omits a field, the
 * frontend must reflect that as `undefined` rather than synthesising a value.
 */
export type NotificationSeverity = 'Info' | 'Important' | 'Critical';

export type NotificationKind =
  | 'IncidentSubmitted'
  | 'IncidentAssigned'
  | 'InvestigationSaved'
  | 'CorrectiveActionCreated'
  | 'CorrectiveActionOverdue'
  | 'CorrectiveActionCompleted'
  | 'EvidenceUploaded'
  | 'EvidenceValidationFailed'
  | 'SlaWarning'
  | 'SlaBreach'
  | 'EscalationCreated'
  | 'EscalationAcknowledged'
  | 'EscalationResolved'
  | 'IncidentResolved'
  | 'IncidentClosed'
  | 'IncidentReopened'
  | 'IdentityAccessViewed';

export interface NotificationPayload {
  id: string;
  kind: NotificationKind;
  severity: NotificationSeverity;
  title: string;
  body: string;
  occurredAtUtc: string;
  incidentId?: string | null;
  incidentReference?: string | null;
  recipientUserId?: string | null;
  roles?: ReadonlyArray<string> | null;
  metadata?: Readonly<Record<string, string>> | null;
}

export const NOTIFICATION_EVENT_NAME = 'notification.received' as const;
