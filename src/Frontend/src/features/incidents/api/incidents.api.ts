import { http } from '@/services/http';
import type {
  IncidentCategory,
  IncidentStatus,
  Severity,
  SlaStage,
} from '@/lib/enums';

/**
 * Wire shape for `GET /api/v1/incidents[/{reference}]` — mirrors
 * FactoryShield.Application.Incidents.Dtos.IncidentSummary.
 *
 * Server-side projections may also include `slaStage` and `slaDueAtUtc`
 * (driven by the approver/resolver/governance projections). We keep them
 * optional so the same client type works against any of the three.
 */
export interface IncidentSummary {
  id: string;
  reference: string;
  category: IncidentCategory;
  severity: Severity;
  status: IncidentStatus;
  /** Optional — emitted by Approver / Resolver / Governance projections. */
  slaStage?: SlaStage;
  /** ISO-8601 UTC; optional — emitted by Approver / Resolver projections. */
  slaDueAtUtc?: string | null;
  factoryId: string;
  description: string;
  observedAtUtc: string;
  submittedAtUtc: string;
  isConfidential: boolean;
}

/**
 * Wire shape for `GET /api/v1/governance/incidents/{ref}/timeline` — mirrors
 * FactoryShield.Application.Governance.Dtos.TimelineEntry.
 */
export interface TimelineEntry {
  id: string;
  incidentId: string;
  reference: string;
  eventType: number;
  actorId: string | null;
  occurredAtUtc: string;
  beforeState: string | null;
  afterState: string | null;
  relatedEntityId: string | null;
  summary: string | null;
}

export interface CreateIncidentRequest {
  factoryId: string;
  category: IncidentCategory;
  severity: Severity;
  observedAtUtc: string;
  description: string;
  departmentId?: string | null;
  lineId?: string | null;
  areaId?: string | null;
  machineId?: string | null;
  qrCodeId?: string | null;
  locationText?: string | null;
  isConfidential?: boolean;
  idempotencyKey?: string | null;
  affectedPersonReference?: string | null;
}

/**
 * Wire shape for `GET /api/v1/incidents/my-summary` — the Reporter home
 * KPI roll-up. Every field is computed against the caller's own
 * submissions, so it is safe to render to any authenticated user.
 */
export interface ReporterSummary {
  totalThisWeek: number;
  awaitingReview: number;
  resolvedThisMonth: number;
  criticalOpen: number;
  byStatus: Partial<Record<IncidentStatus, number>>;
  generatedAtUtc: string;
}

export interface CreateIncidentResult {
  reference: string;
  status: IncidentStatus;
  submittedAtUtc: string;
}

export interface CloseIncidentResult {
  reference: string;
  status: IncidentStatus;
  closedAtUtc: string;
}

export interface UploadEvidenceResult {
  reference: string;
  evidenceId: string;
  fileName: string;
  sha256: string;
  uploadedAtUtc: string;
}

/**
 * Wire shape for `GET /api/v1/incidents/{reference}/evidence` — mirrors
 * FactoryShield.Application.Incidents.Dtos.EvidenceFileDto. Returned so the
 * Attachments tab can render a server-driven gallery (image thumbnails +
 * document icons + download action) without re-uploading the bytes.
 */
export interface EvidenceFileSummary {
  evidenceId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  contentHashSha256: string;
  visibility: number;
  uploadStatus: number;
  scanStatus: number;
  uploadedById: string | null;
  createdAtUtc: string;
  validatedAtUtc: string | null;
}

export interface IncidentEvidenceList {
  incidentId: string;
  reference: string;
  files: EvidenceFileSummary[];
}

/**
 * CommentVisibility enum mirrored on the wire. Values MUST stay in lockstep
 * with `FactoryShield.Domain.Enums.CommentVisibility`.
 */
export const CommentVisibility = {
  Public: 0,
  Internal: 1,
  Restricted: 2,
} as const;

export type CommentVisibilityCode = typeof CommentVisibility[keyof typeof CommentVisibility];

/**
 * DisputeTarget enum mirrored on the wire.
 */
export const DisputeTarget = {
  Approval: 0,
  Rejection: 1,
  Resolution: 2,
  Escalation: 3,
} as const;

export type DisputeTargetCode = typeof DisputeTarget[keyof typeof DisputeTarget];

/**
 * DisputeStatus enum mirrored on the wire.
 */
export const DisputeStatus = {
  Opened: 0,
  UnderReview: 1,
  Upheld: 2,
  Rejected: 3,
  Reopened: 4,
} as const;

export type DisputeStatusCode = typeof DisputeStatus[keyof typeof DisputeStatus];

/**
 * Wire shape for `GET /api/v1/incidents/{reference}/comments` — mirrors
 * `FactoryShield.Application.Incidents.Dtos.IncidentCommentDto`.
 */
export interface IncidentCommentSummary {
  commentId: string;
  incidentId: string;
  reference: string;
  authorId: string;
  authorDisplayName: string | null;
  body: string;
  visibility: CommentVisibilityCode;
  createdAtUtc: string;
  parentCommentId: string | null;
}

export interface IncidentCommentsResult {
  incidentId: string;
  reference: string;
  comments: IncidentCommentSummary[];
}

export interface AddCommentRequest {
  body: string;
  visibility: CommentVisibilityCode;
  parentCommentId?: string | null;
}

export interface AddCommentResult {
  commentId: string;
  incidentId: string;
  reference: string;
  createdAtUtc: string;
  visibility: CommentVisibilityCode;
}

/**
 * Wire shape for `GET /api/v1/incidents/{reference}/disputes` — mirrors
 * `FactoryShield.Application.Incidents.Dtos.DisputeDto`.
 */
export interface DisputeSummary {
  disputeId: string;
  incidentId: string;
  reference: string;
  raisedById: string;
  raisedByDisplayName: string | null;
  target: DisputeTargetCode;
  reason: string;
  status: DisputeStatusCode;
  decisionNote: string | null;
  decidedById: string | null;
  decidedByDisplayName: string | null;
  decidedAtUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface IncidentDisputesResult {
  incidentId: string;
  reference: string;
  disputes: DisputeSummary[];
}

export interface OpenDisputeRequest {
  target: DisputeTargetCode;
  reason: string;
}

export interface OpenDisputeResult {
  disputeId: string;
  incidentId: string;
  reference: string;
  status: DisputeStatusCode;
  createdAtUtc: string;
}

export const incidentsApi = {
  async list(opts?: {
    factoryId?: string;
    status?: IncidentStatus;
    skip?: number;
    take?: number;
    /** Filter to a specific submitter. Server enforces role-aware scoping. */
    submittedBy?: string;
  }): Promise<IncidentSummary[]> {
    const res = await http.get<IncidentSummary[]>('/incidents', {
      params: {
        factoryId: opts?.factoryId,
        status: opts?.status,
        skip: opts?.skip ?? 0,
        take: opts?.take ?? 100,
        submittedBy: opts?.submittedBy,
      },
    });
    return res.data;
  },

  async byReference(reference: string): Promise<IncidentSummary> {
    const res = await http.get<IncidentSummary>(`/incidents/${reference}`);
    return res.data;
  },

  async create(body: CreateIncidentRequest): Promise<CreateIncidentResult> {
    const res = await http.post<CreateIncidentResult>('/incidents', body);
    return res.data;
  },

  /**
   * Reporter-scoped dashboard summary. Returns KPI counts computed from the
   * caller's own submissions only — no cross-user aggregates.
   */
  async mySummary(): Promise<ReporterSummary> {
    const res = await http.get<ReporterSummary>('/incidents/my-summary');
    return res.data;
  },

  async close(reference: string, body?: { closureNote?: string | null }): Promise<CloseIncidentResult> {
    const res = await http.post<CloseIncidentResult>(`/incidents/${reference}/close`, body ?? {});
    return res.data;
  },

  async timeline(reference: string): Promise<TimelineEntry[]> {
    const res = await http.get<TimelineEntry[]>(`/governance/incidents/${reference}/timeline`);
    return res.data;
  },

  /** Multipart upload — caller passes a Blob, sha256 hex, and optional visibility. */
  async uploadEvidence(
    reference: string,
    body: { file: Blob; sha256: string; fileName: string; visibility?: number; idempotencyKey?: string },
  ): Promise<UploadEvidenceResult> {
    const fd = new FormData();
    fd.append('File', body.file, body.fileName);
    fd.append('Sha256', body.sha256);
    if (body.visibility !== undefined) fd.append('Visibility', String(body.visibility));
    if (body.idempotencyKey) fd.append('IdempotencyKey', body.idempotencyKey);
    const res = await http.post<UploadEvidenceResult>(`/incidents/${reference}/evidence`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  /**
   * Lists evidence files attached to an incident (PRD §8.2 APR-04,
   * §8.3 RES-02). The bytes are NOT inlined — the gallery fetches each
   * row through the {@link evidenceDownloadUrl} helper.
   */
  async listEvidence(reference: string): Promise<IncidentEvidenceList> {
    const res = await http.get<IncidentEvidenceList>(`/incidents/${reference}/evidence`);
    return res.data;
  },

  /**
   * Resolves the authenticated download URL for a single evidence file.
   * Because the existing `http` client always attaches the JWT bearer
   * header, the browser fetch (e.g. an `<img src>`-equivalent via
   * `fetch`) must include the same header — see the
   * {@link fetchEvidenceBlob} helper for the blob-prefetch pattern used
   * by the gallery thumbnail preview.
   */
  evidenceDownloadUrl(reference: string, evidenceId: string): string {
    // We deliberately use the same baseURL the http client was created
    // with — `env.apiBaseUrl` is `/api` (Vite dev proxy) so the URL
    // resolves to `/api/v1/incidents/{ref}/evidence/{id}`.
    const base = (http.defaults.baseURL ?? '').replace(/\/$/, '');
    return `${base}/incidents/${encodeURIComponent(reference)}/evidence/${encodeURIComponent(evidenceId)}`;
  },

  /**
   * Fetches an evidence file's bytes using the authenticated http client
   * so the bearer token is attached automatically. Returns an object URL
   * the caller MUST revoke once the preview is no longer needed.
   */
  async fetchEvidenceBlob(reference: string, evidenceId: string): Promise<string> {
    const res = await http.get<Blob>(
      `/incidents/${reference}/evidence/${evidenceId}`,
      { responseType: 'blob' },
    );
    return URL.createObjectURL(res.data);
  },

  /**
   * Lists comments attached to an incident (PRD §8.5 / §10.3 Comments).
   * Visibility scope is filtered server-side based on the caller's role.
   */
  async listComments(reference: string): Promise<IncidentCommentsResult> {
    const res = await http.get<IncidentCommentsResult>(`/incidents/${reference}/comments`);
    return res.data;
  },

  /**
   * Appends a comment to the incident's conversation thread. Returns the
   * server-projected comment row including the server-stamped
   * `createdAtUtc` timestamp.
   */
  async addComment(
    reference: string,
    body: AddCommentRequest,
  ): Promise<AddCommentResult> {
    const res = await http.post<AddCommentResult>(`/incidents/${reference}/comments`, body);
    return res.data;
  },

  /**
   * Lists disputes attached to an incident (PRD §8.4 GOV-04). Read-only —
   * the Open / Decide mutations live behind their own endpoints.
   */
  async listDisputes(reference: string): Promise<IncidentDisputesResult> {
    const res = await http.get<IncidentDisputesResult>(`/incidents/${reference}/disputes`);
    return res.data;
  },

  /**
   * Opens a dispute against the incident. The server enforces RBAC; the
   * caller's role determines which dispute targets are accepted (PRD §8.4).
   */
  async openDispute(
    reference: string,
    body: OpenDisputeRequest,
  ): Promise<OpenDisputeResult> {
    const res = await http.post<OpenDisputeResult>(`/incidents/${reference}/disputes`, body);
    return res.data;
  },
};