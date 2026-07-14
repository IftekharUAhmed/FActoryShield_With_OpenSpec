import { http } from '@/services/http';

/**
 * Wire shape for `GET /api/v1/approvals/resolvers` — mirrors
 * `FactoryShield.Application.Approvals.Queries.ListResolvers.ResolverSummaryDto`
 * (added to power the worker-friendly Resolver picker in the Approver
 * "Approve &amp; assign" modal, per PRD APR-05).
 *
 * Only the Approver (and Administrator) roles can call this endpoint —
 * the controller is scoped by `[Authorize(Roles = ApproverOrAdmin)]`.
 */
export interface ResolverSummary {
  id: string;
  displayName: string;
  username: string;
  email: string | null;
}

export const resolversApi = {
  /** Active Resolver users, sorted by display name (server-side). */
  async list(): Promise<ResolverSummary[]> {
    const res = await http.get<ResolverSummary[]>('/approvals/resolvers', {
      params: { take: 200 },
    });
    return res.data;
  },
};