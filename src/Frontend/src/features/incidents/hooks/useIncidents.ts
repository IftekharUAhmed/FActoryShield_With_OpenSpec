import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  incidentsApi,
  type AddCommentRequest,
  type CreateIncidentRequest,
  type OpenDisputeRequest,
} from '@/features/incidents/api/incidents.api';
import type { IncidentStatus } from '@/lib/enums';
import { useAppStore } from '@/store';

/**
 * MyReportsPage / HomePage — list incidents scoped to the current user.
 *
 * The backend enforces role-aware scoping server-side (PRD §15.2):
 *  - Reporters always receive only incidents they themselves submitted, no
 *    matter what `submittedBy` they pass.
 *  - Operations staff receive the existing factory/status view and may
 *    optionally pass `submittedBy` to drill into a specific user.
 *
 * We still forward the current user id (when known) so the React Query
 * cache key is stable per actor and the URL is self-documenting.
 */
export function useIncidentsList(opts?: {
  status?: IncidentStatus;
  take?: number;
  submittedBy?: string | null;
}) {
  const userId = useAppStore((s) => s.auth.user?.id ?? null);
  const active = useAppStore((s) => s.persona.active);

  // Reporters are ALWAYS scoped to themselves — the server enforces it but we
  // also pass `submittedBy` so the wire URL is unambiguous in dev logs.
  const isReporter = active === 'Reporter';
  const submittedBy = isReporter ? userId : (opts?.submittedBy ?? null);

  return useQuery({
    queryKey: [
      'incidents',
      'list',
      opts?.status ?? null,
      opts?.take ?? 100,
      submittedBy,
    ],
    queryFn: () =>
      incidentsApi.list({
        status: opts?.status,
        take: opts?.take,
        submittedBy: submittedBy ?? undefined,
      }),
  });
}

/** IncidentDetailLayout — single incident. */
export function useIncident(reference: string | undefined) {
  return useQuery({
    queryKey: ['incident', reference],
    queryFn: () => incidentsApi.byReference(reference as string),
    enabled: Boolean(reference),
    staleTime: 60_000,
  });
}

/** Timeline / Audit tabs — PRD GOV-01. */
export function useIncidentTimeline(reference: string | undefined) {
  return useQuery({
    queryKey: ['incident', reference, 'timeline'],
    queryFn: () => incidentsApi.timeline(reference as string),
    enabled: Boolean(reference),
    staleTime: Infinity,
  });
}

/** PRD REP-02 — create incident from the wizard. */
export function useCreateIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateIncidentRequest) => incidentsApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incidents', 'list'] });
      qc.invalidateQueries({ queryKey: ['incidents', 'my-summary'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
      qc.invalidateQueries({ queryKey: ['approvals', 'pending'] });
    },
  });
}

/** Close a resolved incident. */
export function useCloseIncident() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { reference: string; closureNote?: string | null }) =>
      incidentsApi.close(vars.reference, { closureNote: vars.closureNote }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['incident', vars.reference] });
      qc.invalidateQueries({ queryKey: ['incidents', 'list'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
    },
  });
}

/** Upload evidence to an incident (TabAttachments + ReporterWizard Step 3). */
export function useUploadEvidence(reference: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { file: Blob; sha256: string; fileName: string; visibility?: number; idempotencyKey?: string }) =>
      incidentsApi.uploadEvidence(reference, vars),
    onSuccess: () => {
      // Invalidate the incident detail so any server-side evidence list
      // projection refreshes, and the timeline so the EVIDENCE_UPLOADED
      // audit event shows up the next time the user opens it.
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'evidence'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
    },
  });
}

/**
 * Attachments gallery (TabAttachments) — server-driven list of evidence
 * files attached to an incident (PRD §8.2 APR-04, §8.3 RES-02). Returns
 * the metadata projection; bytes are fetched on demand by the gallery.
 */
export function useIncidentEvidence(reference: string | undefined) {
  return useQuery({
    queryKey: ['incident', reference, 'evidence'],
    queryFn: () => incidentsApi.listEvidence(reference as string),
    enabled: Boolean(reference),
    staleTime: 30_000,
  });
}

/**
 * Comments tab — server-driven conversation thread (PRD §8.5 / §10.3).
 * `staleTime` is short so newly-posted comments show up without a manual
 * reload when the user toggles between tabs.
 */
export function useIncidentComments(reference: string | undefined) {
  return useQuery({
    queryKey: ['incident', reference, 'comments'],
    queryFn: () => incidentsApi.listComments(reference as string),
    enabled: Boolean(reference),
    staleTime: 5_000,
  });
}

/**
 * Append a comment to the incident's thread. Invalidates the comments
 * list and the incident timeline so the audit entry appears in both
 * surfaces.
 */
export function useAddComment(reference: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: AddCommentRequest) =>
      incidentsApi.addComment(reference, vars),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incident', reference, 'comments'] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
    },
  });
}

/**
 * Disputes tab — server-driven dispute list (PRD §8.4 GOV-04).
 */
export function useIncidentDisputes(reference: string | undefined) {
  return useQuery({
    queryKey: ['incident', reference, 'disputes'],
    queryFn: () => incidentsApi.listDisputes(reference as string),
    enabled: Boolean(reference),
    staleTime: 5_000,
  });
}

/**
 * Open a dispute against the incident.
 */
export function useOpenDispute(reference: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: OpenDisputeRequest) =>
      incidentsApi.openDispute(reference, vars),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['incident', reference, 'disputes'] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
    },
  });
}