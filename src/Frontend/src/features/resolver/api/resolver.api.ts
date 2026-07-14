import { http } from '@/services/http';
import type {
  IncidentCategory,
  IncidentStatus,
  Severity,
  SlaStage,
} from '@/lib/enums';

/**
 * Wire shape for `GET /api/v1/resolver/assignments` — mirrors
 * FactoryShield.Application.Resolver.Dtos.AssignmentSummary.
 */
export interface AssignmentSummary {
  id: string;
  reference: string;
  category: IncidentCategory;
  severity: Severity;
  status: IncidentStatus;
  slaStage: SlaStage;
  slaDueAtUtc: string | null;
  factoryId: string;
  departmentId: string | null;
  resolverId: string;
  approverId: string | null;
  description: string;
  observedAtUtc: string;
  submittedAtUtc: string;
}

export interface InvestigationSnapshot {
  id: string;
  investigatorId: string;
  startedAtUtc: string | null;
  targetCompletionAtUtc: string | null;
  notes: string | null;
  findings: string | null;
  immediateAction: string | null;
  lessonsLearned: string | null;
  riskLevel: Severity | null;
  rootCause: string | null;
  checklistCompleted: boolean;
  updatedAtUtc: string;
}

/** Wire shape for `GET /api/v1/resolver/assignments/{ref}`. */
export interface AssignmentDetail extends AssignmentSummary {
  investigation: InvestigationSnapshot | null;
  correctiveActionCount: number;
  correctiveActionsCompleted: number;
}

export interface SaveInvestigationRequest {
  startedAtUtc?: string | null;
  targetCompletionAtUtc?: string | null;
  notes?: string | null;
  findings?: string | null;
  immediateAction?: string | null;
  lessonsLearned?: string | null;
  riskLevel?: Severity | null;
  rootCause?: string | null;
  checklistCompleted: boolean;
}

export interface SaveInvestigationResult {
  reference: string;
  investigationId: string;
  updatedAtUtc: string;
}

export interface CreateCorrectiveActionRequest {
  title: string;
  description?: string | null;
  ownerId: string;
  priority: Severity;
  dueAtUtc?: string | null;
  verificationMethod?: string | null;
  estimatedCost?: number | null;
}

export interface CreateCorrectiveActionResult {
  reference: string;
  correctiveActionId: string;
  status: number;
}

export interface ResolveIncidentResult {
  reference: string;
  status: IncidentStatus;
  resolvedAtUtc: string;
}

export interface EscalateAssignmentResult {
  reference: string;
  status: IncidentStatus;
  escalatedAtUtc: string;
}

/**
 * Wire shape for `GET /api/v1/resolver/assignable-users` — mirrors
 * `FactoryShield.Application.Resolver.Queries.ListAssignableUsers.AssignableUserDto`.
 *
 * The Resolver's CAPA create form uses this to render a worker-friendly
 * picker (displayName + username) while submitting the underlying Guid.
 * Administrative database IDs remain hidden from everyday terminal users.
 */
export interface AssignableUser {
  id: string;
  displayName: string;
  username: string;
}

export const resolverApi = {
  async assignments(opts?: { skip?: number; take?: number }): Promise<AssignmentSummary[]> {
    const res = await http.get<AssignmentSummary[]>('/resolver/assignments', {
      params: { skip: opts?.skip ?? 0, take: opts?.take ?? 100 },
    });
    return res.data;
  },
  async assignmentByReference(reference: string): Promise<AssignmentDetail> {
    const res = await http.get<AssignmentDetail>(`/resolver/assignments/${reference}`);
    return res.data;
  },
  async saveInvestigation(reference: string, body: SaveInvestigationRequest): Promise<SaveInvestigationResult> {
    const res = await http.put<SaveInvestigationResult>(`/resolver/assignments/${reference}/investigation`, body);
    return res.data;
  },
  async createCorrectiveAction(reference: string, body: CreateCorrectiveActionRequest): Promise<CreateCorrectiveActionResult> {
    const res = await http.post<CreateCorrectiveActionResult>(`/resolver/assignments/${reference}/corrective-actions`, body);
    return res.data;
  },
  async resolve(reference: string, body: { resolutionNote?: string | null }): Promise<ResolveIncidentResult> {
    const res = await http.post<ResolveIncidentResult>(`/resolver/assignments/${reference}/resolve`, body);
    return res.data;
  },
  async escalate(reference: string, body: { reason: string }): Promise<EscalateAssignmentResult> {
    const res = await http.post<EscalateAssignmentResult>(`/resolver/assignments/${reference}/escalate`, body);
    return res.data;
  },
  /**
   * Active users the current Resolver can nominate as the owner of a CAPA
   * (other Resolvers + Administrators). Cached briefly on the client; small
   * directory and changes rarely.
   */
  async assignableUsers(opts?: { skip?: number; take?: number }): Promise<AssignableUser[]> {
    const res = await http.get<AssignableUser[]>('/resolver/assignable-users', {
      params: { skip: opts?.skip ?? 0, take: opts?.take ?? 200 },
    });
    return res.data;
  },
};
