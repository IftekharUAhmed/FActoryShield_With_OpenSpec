import { http } from '@/services/http';
import type {
  IncidentCategory,
  IncidentStatus,
  Severity,
  SlaStage,
} from '@/lib/enums';

/**
 * Wire shape for `GET /api/v1/approvals/pending` — mirrors
 * FactoryShield.Application.Approvals.Dtos.ApprovalQueueItem with the
 * extended server projection that includes claim owner + factory /
 * department / line display strings. The richer projection lets the
 * Figma queue render "Claimed by you / by Name / by another approver"
 * badges without a second round-trip per row.
 */
export interface ApprovalQueueItem {
  id: string;
  reference: string;
  category: IncidentCategory;
  severity: Severity;
  status: IncidentStatus;
  slaStage: SlaStage;
  slaDueAtUtc: string | null;
  factoryId: string;
  factoryName?: string | null;
  departmentId: string | null;
  departmentName?: string | null;
  lineName?: string | null;
  description: string;
  observedAtUtc: string;
  submittedAtUtc: string;
  isClaimed: boolean;
  claimedByApproverId: string | null;
  claimedByApproverName?: string | null;
  claimedAtUtc?: string | null;
  /** Optional pre-computed SLA elapsed % used by the progress bar (Figma
   *  shows e.g. "78% SLA elapsed"). Computed server-side. */
  slaElapsedPercent?: number | null;
  /** Optional pre-computed age-in-minutes for the row ("45m ago"). */
  ageMinutes?: number | null;
  /** Optional pre-computed SLA remaining hours for the row ("4h 30m"). */
  slaRemainingMinutes?: number | null;
}

export interface ClaimApprovalResult {
  reference: string;
  claimedByApproverId: string;
  claimedAtUtc: string;
}

export interface ApproveApprovalResult {
  reference: string;
  status: IncidentStatus;
  resolverId: string;
  approverId: string;
  decidedAtUtc: string;
}

export interface RejectApprovalResult {
  reference: string;
  status: IncidentStatus;
  approverId: string;
  reason: string;
  decidedAtUtc: string;
}

/**
 * Wire shape for `GET /api/v1/approvals/decisions` — mirrors the
 * /approvals/decisions server projection for the My Decisions tab.
 *
 * Implements APPROVER.md §7: the Approver's historical approve / reject
 * outcomes, joined with the current incident status and the handoff note
 * or rejection reason text. Pagination via skip / take.
 */
export interface ApprovalDecision {
  reference: string;
  decision: 'Approve' | 'Reject' | 'RequestInfo' | 'Reassign' | 'Escalate';
  outcome?: string | null;
  handoffNote?: string | null;
  rejectReason?: string | null;
  reason?: string | null;
  resolverId?: string | null;
  resolverName?: string | null;
  approverId: string;
  approverName?: string | null;
  decidedAtUtc: string;
  currentStatus: IncidentStatus;
}

/**
 * Returns the aggregate Approver-scoped counters used by the Home
 * KPI strip + sidebar breakdown widgets. Mirrors
 * `GET /api/v1/approvals/summary` on the backend (added to power the
 * Figma "Today's Summary" + "SLA Breakdown" tiles).
 */
export interface ApproverSummary {
  /** Number of incidents routed to this Approver right now. */
  pendingCount: number;
  /** Number of incidents already claimed by the current Approver. */
  claimedByMeCount: number;
  /** Number of pending incidents whose SLA is currently BREACHED. */
  slaBreachedCount: number;
  /** Number of pending incidents whose SLA is CRITICAL. */
  slaCriticalCount: number;
  /** Number of pending incidents whose SLA is WARNING. */
  slaWarningCount: number;
  /** Number of pending incidents whose SLA is HEALTHY. */
  slaHealthyCount: number;
  /** Past 24h roll-up. */
  reviewedToday: number;
  /** Average review time in minutes (approve + reject). */
  avgReviewTimeMinutes: number;
  /** SLA compliance percent for incidents handled by this approver
   *  (approved/rejected before breach). */
  slaCompliancePercent: number;
  /** Decisions in last 7 days (for the "Decisions this week" tile). */
  decisionsThisWeek: number;
  /** Approval rate, 0..1. */
  approvalRate: number;
  /** Rejection rate, 0..1. */
  rejectionRate: number;
  /** "Returned for info" rate, 0..1. */
  returnedForInfoRate: number;
  /** Escalation rate, 0..1. */
  escalationRate: number;
  /** Average time to claim, in minutes, across incidents claimed by this user. */
  avgTimeToClaimMinutes: number;
  /** Server timestamp for the snapshot. */
  generatedAtUtc: string;
}

export const approvalsApi = {
  async pending(opts?: {
    skip?: number;
    take?: number;
    /** Optional server-side filter — currently best-effort, the UI also
     *  filters client-side for instant feedback. */
    severity?: number;
    status?: number;
    slaStage?: number;
    search?: string;
    /** Return only rows claimed by the calling Approver. */
    onlyMineClaimed?: boolean;
  }): Promise<ApprovalQueueItem[]> {
    const res = await http.get<ApprovalQueueItem[]>('/approvals/pending', {
      params: {
        skip: opts?.skip ?? 0,
        take: opts?.take ?? 100,
        severity: opts?.severity,
        status: opts?.status,
        slaStage: opts?.slaStage,
        search: opts?.search,
        onlyMineClaimed: opts?.onlyMineClaimed,
      },
    });
    return res.data;
  },
  async claim(reference: string): Promise<ClaimApprovalResult> {
    const res = await http.post<ClaimApprovalResult>(`/approvals/${reference}/claim`);
    return res.data;
  },
  async approve(
    reference: string,
    body: { resolverId: string; handoffNote?: string | null },
  ): Promise<ApproveApprovalResult> {
    const res = await http.post<ApproveApprovalResult>(`/approvals/${reference}/approve`, body);
    return res.data;
  },
  async reject(reference: string, body: { reason: string }): Promise<RejectApprovalResult> {
    const res = await http.post<RejectApprovalResult>(`/approvals/${reference}/reject`, body);
    return res.data;
  },
  async decisions(opts?: { skip?: number; take?: number }): Promise<ApprovalDecision[]> {
    const res = await http.get<ApprovalDecision[]>('/approvals/decisions', {
      params: { skip: opts?.skip ?? 0, take: opts?.take ?? 100 },
    });
    return res.data;
  },
  /** Approver-scoped aggregate counters (Home / Queue sidebars). */
  async summary(): Promise<ApproverSummary> {
    const res = await http.get<ApproverSummary>('/approvals/summary');
    return res.data;
  },
};

/* ------------------------------------------------------------------ *
 * Default-empty ApproverSummary — keeps hooks safe-renderable while
 * the query is loading or in an error state. Numeric defaults are 0,
 * rate defaults are nullable so the UI can distinguish "no data" from
 * "0%". Server-blessed timestamp is epoch-zero.
 * ------------------------------------------------------------------ */
export const EMPTY_APPROVER_SUMMARY: ApproverSummary = {
  pendingCount: 0,
  claimedByMeCount: 0,
  slaBreachedCount: 0,
  slaCriticalCount: 0,
  slaWarningCount: 0,
  slaHealthyCount: 0,
  reviewedToday: 0,
  avgReviewTimeMinutes: 0,
  slaCompliancePercent: 100,
  decisionsThisWeek: 0,
  approvalRate: 0,
  rejectionRate: 0,
  returnedForInfoRate: 0,
  escalationRate: 0,
  avgTimeToClaimMinutes: 0,
  generatedAtUtc: new Date(0).toISOString(),
};

export function summaryOrEmpty(s: ApproverSummary | undefined): ApproverSummary {
  return s ?? EMPTY_APPROVER_SUMMARY;
}