/**
 * Canonical enums mirrored from FactoryShield.Domain.Enums (C#).
 *
 * Values match the integer ordinals emitted by the .NET 10 backend so the
 * frontend and backend share the exact same wire vocabulary. Keep these in
 * lockstep with the C# enums if the backend ever extends them.
 */

export const IncidentStatus = {
  Draft: 0,
  OfflineQueued: 1,
  Submitted: 2,
  Claimed: 3,
  PendingReporterInput: 4,
  Approved: 5,
  Rejected: 6,
  Assigned: 7,
  InInvestigation: 8,
  RootCauseIdentified: 9,
  CapaOpen: 10,
  CapaInProgress: 11,
  PendingCloseApproval: 12,
  Resolved: 13,
  Closed: 14,
  Escalated: 15,
  Reopened: 16,
} as const;
export type IncidentStatus = (typeof IncidentStatus)[keyof typeof IncidentStatus];

export const Severity = {
  Low: 0,
  Medium: 1,
  High: 2,
  Critical: 3,
} as const;
export type Severity = (typeof Severity)[keyof typeof Severity];

export const SlaStage = {
  OnTrack: 0,
  Healthy: 1,
  Warning: 2,
  Critical: 3,
  Breached: 4,
  Paused: 5,
  Exempt: 6,
} as const;
export type SlaStage = (typeof SlaStage)[keyof typeof SlaStage];

export const IncidentCategory = {
  Safety: 0,
  Quality: 1,
  Maintenance: 2,
  Environmental: 3,
  Security: 4,
  Compliance: 5,
  Production: 6,
  Other: 99,
} as const;
export type IncidentCategory = (typeof IncidentCategory)[keyof typeof IncidentCategory];

export const CapaStatus = {
  Open: 0,
  InProgress: 1,
  Completed: 2,
  Verified: 3,
  Overdue: 4,
  Cancelled: 5,
} as const;
export type CapaStatus = (typeof CapaStatus)[keyof typeof CapaStatus];

export const TimelineEventType = {
  IncidentCreated: 0,
  EvidenceUploaded: 1,
  OfflineSynced: 2,
  ApprovalClaimed: 3,
  ApprovalApproved: 4,
  ApprovalRejected: 5,
  RequestInfoSent: 6,
  ReporterClarified: 7,
  IncidentReclassified: 8,
  IncidentEscalated: 9,
  ResolverAssigned: 10,
  InvestigationSaved: 11,
  RootCauseSet: 12,
  CorrectiveActionCreated: 13,
  CorrectiveActionStatusChanged: 14,
  EvidenceValidated: 15,
  IncidentResolved: 16,
  CloseApprovalRequested: 17,
  IncidentClosed: 18,
  IncidentReopened: 19,
  CommentAdded: 20,
  ConfigChanged: 21,
  IdentityViewed: 22,
} as const;
export type TimelineEventType = (typeof TimelineEventType)[keyof typeof TimelineEventType];

/* ---------------------------------------------------------------- *
 * Display helpers — token-driven labels and tailwind tones
 * ---------------------------------------------------------------- */
export const INCIDENT_STATUS_LABELS: Record<number, string> = {
  0: 'Draft',
  1: 'Offline Queued',
  2: 'Submitted',
  3: 'Claimed',
  4: 'Pending Reporter Input',
  5: 'Approved',
  6: 'Rejected',
  7: 'Assigned',
  8: 'In Investigation',
  9: 'Root Cause Identified',
  10: 'CAPA Open',
  11: 'CAPA In Progress',
  12: 'Pending Close Approval',
  13: 'Resolved',
  14: 'Closed',
  15: 'Escalated',
  16: 'Reopened',
};

export const SEVERITY_LABELS: Record<number, string> = {
  0: 'Low',
  1: 'Medium',
  2: 'High',
  3: 'Critical',
};

export const SEVERITY_TONE: Record<number, 'success' | 'info' | 'warning' | 'danger'> = {
  0: 'success',
  1: 'info',
  2: 'warning',
  3: 'danger',
};

export const SLA_STAGE_LABELS: Record<number, string> = {
  0: 'On Track',
  1: 'Healthy',
  2: 'Warning',
  3: 'Critical',
  4: 'Breached',
  5: 'Paused',
  6: 'Exempt',
};

export const SLA_TONE: Record<number, 'success' | 'info' | 'warning' | 'danger'> = {
  0: 'success',
  1: 'success',
  2: 'warning',
  3: 'danger',
  4: 'danger',
  5: 'info',
  6: 'info',
};

export const CATEGORY_LABELS: Record<number, string> = {
  0: 'Safety',
  1: 'Quality',
  2: 'Maintenance',
  3: 'Environmental',
  4: 'Security',
  5: 'Compliance',
  6: 'Production',
  99: 'Other',
};

export const TIMELINE_EVENT_LABELS: Record<number, string> = {
  0: 'Incident created',
  1: 'Evidence uploaded',
  2: 'Offline synced',
  3: 'Approval claimed',
  4: 'Approval approved',
  5: 'Approval rejected',
  6: 'Information requested',
  7: 'Reporter clarified',
  8: 'Incident reclassified',
  9: 'Incident escalated',
  10: 'Resolver assigned',
  11: 'Investigation saved',
  12: 'Root cause set',
  13: 'Corrective action created',
  14: 'Corrective action updated',
  15: 'Evidence validated',
  16: 'Incident resolved',
  17: 'Close approval requested',
  18: 'Incident closed',
  19: 'Incident reopened',
  20: 'Comment added',
  21: 'Configuration changed',
  22: 'Identity viewed',
};

export const INCIDENT_STATUS_TONE: Record<number, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  0: 'neutral',
  1: 'neutral',
  2: 'info',
  3: 'info',
  4: 'warning',
  5: 'success',
  6: 'danger',
  7: 'info',
  8: 'info',
  9: 'info',
  10: 'warning',
  11: 'warning',
  12: 'warning',
  13: 'success',
  14: 'success',
  15: 'danger',
  16: 'warning',
};

export function labelFor(map: Record<number, string>, raw: unknown, fallback = 'Unknown'): string {
  const n = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(n) ? (map[n] ?? fallback) : fallback;
}

/** Loose number-keyed map — the backend serializes enums as numeric keys but
 * the wire type doesn't always preserve the literal enum type, so we widen
 * with this structural helper for ergonomic dot-lookup. */
export type NumberMap = Record<number, number>;