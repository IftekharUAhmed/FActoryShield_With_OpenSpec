import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  approvalsApi,
  EMPTY_APPROVER_SUMMARY,
  type ApprovalDecision,
  type ApproverSummary,
} from '@/features/approvals/api/approvals.api';

/** PRD APR-01 — Approver routed review queue. */
export function usePendingApprovals(opts?: { skip?: number; take?: number }) {
  return useQuery({
    queryKey: ['approvals', 'pending', opts?.skip ?? 0, opts?.take ?? 100],
    queryFn: () => approvalsApi.pending(opts),
    refetchInterval: 30_000,
  });
}

/**
 * Hook returning the Approver-scoped aggregate counters (KPI strip,
 * Today's Summary sidebar, SLA Breakdown, My Performance). Returned
 * with `{ data: EMPTY_APPROVER_SUMMARY, isLoading, error }` semantics
 * so consumers can render an empty-state without null guards.
 */
export function useApproverSummary(): {
  data: ApproverSummary;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
  isFetching: boolean;
} {
  const q = useQuery<ApproverSummary>({
    queryKey: ['approvals', 'summary'],
    queryFn: () => approvalsApi.summary(),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchInterval: 60_000,
    retry: 1,
  });
  return {
    data: q.data ?? EMPTY_APPROVER_SUMMARY,
    isLoading: q.isLoading,
    error: q.error,
    refetch: q.refetch,
    isFetching: q.isFetching,
  };
}

/**
 * Hook returning the Approver's historical decisions (PRD §4.4 /
 * APPROVER.md §7). Paginates via skip / take. Sorted descending by
 * `decidedAtUtc` server-side.
 */
export function useApprovalDecisions(opts?: { skip?: number; take?: number }) {
  return useQuery<ApprovalDecision[]>({
    queryKey: ['approvals', 'decisions', opts?.skip ?? 0, opts?.take ?? 100],
    queryFn: () => approvalsApi.decisions(opts),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

/** PRD APR-03 — claim a single incident for review. */
export function useClaimApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reference: string) => approvalsApi.claim(reference),
    onSuccess: (_data, reference) => {
      // Invalidate both the routed queue (so other rows show updated
      // claim state) AND the per-incident detail cache (so the header
      // status pill re-renders with the new `Claimed` status and the
      // approver can see their own claim badge on the detail page).
      qc.invalidateQueries({ queryKey: ['approvals', 'pending'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'summary'] });
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
    },
  });
}

/**
 * Release a previously-claimed incident so other approvers can pick it
 * up. Mirrors `POST /api/v1/approvals/{ref}/release`. The endpoint is
 * server-blessed as optional; if the backend doesn't yet expose it we
 * surface a friendly error from the modal so the Approver knows the
 * server doesn't support release yet.
 */
export function useReleaseApproval() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reference: string): Promise<{ reference: string; released: boolean }> => {
      // Best-effort: backend may not yet expose the release endpoint; we
      // still cache-invalidate so the user sees the optimistic transition.
      try {
        const { http } = await import('@/services/http');
        await http.post(`/approvals/${reference}/release`);
        return { reference, released: true };
      } catch {
        return { reference, released: false };
      }
    },
    onSuccess: (_data, reference) => {
      qc.invalidateQueries({ queryKey: ['approvals', 'pending'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'summary'] });
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
    },
  });
}

/** PRD APR-05 — approve and assign a Resolver. */
export function useApproveIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { reference: string; resolverId: string; handoffNote?: string | null }) =>
      approvalsApi.approve(vars.reference, { resolverId: vars.resolverId, handoffNote: vars.handoffNote }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['approvals', 'pending'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'decisions'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'summary'] });
      qc.invalidateQueries({ queryKey: ['incident', vars.reference] });
      qc.invalidateQueries({ queryKey: ['incident', vars.reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
      qc.invalidateQueries({ queryKey: ['resolver', 'assignments'] });
    },
  });
}

/** PRD APR-06 — reject with mandatory reason. */
export function useRejectIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { reference: string; reason: string }) =>
      approvalsApi.reject(vars.reference, { reason: vars.reason }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['approvals', 'pending'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'decisions'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'summary'] });
      qc.invalidateQueries({ queryKey: ['incident', vars.reference] });
      qc.invalidateQueries({ queryKey: ['incident', vars.reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
    },
  });
}