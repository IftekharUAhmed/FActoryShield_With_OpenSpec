import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import {
  resolverApi,
  type CreateCorrectiveActionRequest,
  type SaveInvestigationRequest,
} from '@/features/resolver/api/resolver.api';
import { useAppStore } from '@/store';

/**
 * Shape produced by ASP.NET Core's middleware for validation failures.
 * Mirrors `Microsoft.AspNetCore.Mvc.ValidationProblemDetails`
 * (RFC 7807 ProblemDetails for HTTP APIs).
 *
 * Field-level messages live under `errors[field]` as `string[]`. The
 * backend's FluentValidation pipeline (see `ValidationBehavior` in
 * `Program.cs` and `ExceptionHandlingMiddleware`) populates this map with
 * the exact reason(s) a request was rejected — e.g.
 * `{ errors: { Title: ["title is required."] } }`. Without reading this
 * field, the UI would only ever show the generic `title: "Validation Failed"`.
 */
interface ValidationProblemPayload {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** Field-name → array of human-readable messages. */
  errors?: Record<string, string[] | string | undefined | null>;
  /** Sometimes the inner message lives here as a free string. */
  message?: string;
  error?: string;
}

/**
 * Pull a structured, user-readable message from an Axios error.
 *
 * The .NET backend emits three error shapes that we must decode:
 *   1. RFC 7807 `ValidationProblemDetails` (400 with `errors`) — produced
 *      by `ExceptionHandlingMiddleware.WriteValidationProblemAsync` for
 *      FluentValidation failures. This is the dominant shape and the one
 *      we were previously swallowing.
 *   2. RFC 7807 `ProblemDetails` (4xx/5xx with `title`/`detail`) —
 *      `KeyNotFoundException`, `UnauthorizedAccessException`, generic
 *      `InvalidOperationException` etc.
 *   3. Plain `{ message }` / `{ error }` JSON bodies from the controller's
 *      manual `BadRequest(new { error = "..." })` returns.
 *
 * We probe in priority order so the resolver-facing UI shows *why* a
 * request was rejected (e.g. "title is required." or "dueAtUtc must be in
 * the future.") instead of a generic "Request failed with status code 400".
 */
export function describeAxiosError(err: unknown): string {
  const ax = err as AxiosError<ValidationProblemPayload> | undefined;
  if (!ax) return 'Unknown error';
  const status = ax.response?.status;
  const raw: unknown = ax.response?.data;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed) return trimmed;
  }
  if (raw && typeof raw === 'object') {
    const r = raw as ValidationProblemPayload;

    // (1) RFC 7807 ValidationProblemDetails — flatten `errors[field] = [...]`
    //     into a single human-readable list. This is the primary path for
    //     FluentValidation failures (e.g. missing OwnerId, past DueAtUtc).
    if (r.errors && typeof r.errors === 'object') {
      const parts: string[] = [];
      for (const [field, msgs] of Object.entries(r.errors)) {
        if (!msgs) continue;
        const arr = Array.isArray(msgs) ? msgs : [msgs];
        for (const m of arr) {
          if (typeof m === 'string' && m.trim()) {
            parts.push(field ? `${field}: ${m.trim()}` : m.trim());
          }
        }
      }
      if (parts.length > 0) {
        // Prefix with the top-level title when it's a real problem title
        // (e.g. "Validation Failed"). Skip when it's just "Bad Request" —
        // surfacing the field errors alone is more useful.
        const title = typeof r.title === 'string' ? r.title.trim() : '';
        const shouldPrefix = title && title.toLowerCase() !== 'bad request'
          && !/^\d+$/.test(title);
        return shouldPrefix ? `${title}: ${parts.join('; ')}` : parts.join('; ');
      }
    }

    // (2) RFC 7807 ProblemDetails `detail` / `title`.
    if (typeof r.detail === 'string' && r.detail.trim()) return r.detail.trim();
    if (typeof r.message === 'string' && r.message.trim()) return r.message.trim();
    if (typeof r.error === 'string' && r.error.trim()) return r.error.trim();
    if (typeof r.title === 'string' && r.title.trim()) return r.title.trim();
  }
  if (ax.message) return ax.message;
  return `Request failed with status ${status ?? 'unknown'}`;
}

/** PRD RES-01 — resolver assignment queue. */
export function useResolverAssignments(opts?: { take?: number }) {
  return useQuery({
    queryKey: ['resolver', 'assignments', opts?.take ?? 100],
    queryFn: () => resolverApi.assignments({ take: opts?.take }),
    refetchInterval: 30_000,
  });
}

/** PRD RES-02 — single assignment detail (also serves TabInvestigation / TabCapa). */
export function useAssignmentDetail(reference: string | undefined) {
  return useQuery({
    queryKey: ['resolver', 'assignment', reference],
    queryFn: () => resolverApi.assignmentByReference(reference as string),
    enabled: Boolean(reference),
  });
}

/** PRD RES-03 — investigation save. Errors surface explicitly (PRD §12). */
export function useSaveInvestigation(reference: string) {
  const qc = useQueryClient();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  return useMutation<
    Awaited<ReturnType<typeof resolverApi.saveInvestigation>>,
    AxiosError<ValidationProblemPayload>,
    SaveInvestigationRequest
  >({
    mutationFn: (body) => resolverApi.saveInvestigation(reference, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resolver', 'assignment', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
    },
    onError: (err) => {
      const status = err.response?.status;
      const detail = describeAxiosError(err);
      pushToast({
        tone: 'error',
        title: status ? `Save failed (HTTP ${status})` : 'Save failed',
        description: detail,
      });
      // eslint-disable-next-line no-console -- surface to dev console for triage
      console.error('[useSaveInvestigation] failure', { reference, status, detail, err });
    },
  });
}

/** PRD RES-05 — create corrective action.
 *
 * Per PRD §12 ("No silent failure for save/submit actions") and §15.4
 * ("Audit write failure must block or explicitly mark the source operation
 * as failed, not silently continue"), every backend rejection MUST surface
 * to the resolver-facing UI. We therefore:
 *   1. Always `throw` from `mutationFn` (Axios already does so on non-2xx).
 *   2. Implement an explicit `onError` handler that pushes an error toast
 *      via the Zustand UI store. Components additionally render an
 *      inline `<ErrorState>` banner bound to `mutation.error` so the
 *      failure is impossible to miss.
 *   3. On success, invalidate every query whose cache might surface CAPA
 *      rollups or audit timeline data: the resolver assignment detail,
 *      the cross-persona incident detail (used by the header status
 *      pill), the immutable incident timeline, the resolver queue list,
 *      and the governance counters/dashboard so KPIs refresh.
 */
export function useCreateCorrectiveAction(reference: string) {
  const qc = useQueryClient();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  return useMutation<
    Awaited<ReturnType<typeof resolverApi.createCorrectiveAction>>,
    AxiosError<ValidationProblemPayload>,
    CreateCorrectiveActionRequest
  >({
    mutationFn: (body) => resolverApi.createCorrectiveAction(reference, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resolver', 'assignment', reference] });
      qc.invalidateQueries({ queryKey: ['resolver', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
    },
    onError: (err) => {
      // Surface every backend rejection to the resolver as both a global
      // toast AND make `mutation.error` available so call sites can render
      // a contextual `<ErrorState>` banner next to the form. Never silent.
      const status = err.response?.status;
      const detail = describeAxiosError(err);
      pushToast({
        tone: 'error',
        title: status ? `CAPA creation failed (HTTP ${status})` : 'CAPA creation failed',
        description: detail,
      });
      // eslint-disable-next-line no-console -- surface to dev console for triage
      console.error('[useCreateCorrectiveAction] failure', { reference, status, detail, err });
    },
  });
}

/** PRD RES-07 — resolve incident.
 *
 * Posts `{ resolutionNote? }` to `POST /api/v1/resolver/assignments/{ref}/resolve`.
 * The backend transitions the incident to `Resolved` and emits an
 * `INCIDENT_RESOLVED` timeline event (RES-07 / §9.3). On success we
 * invalidate every query that derives state from the workflow transition
 * so the UI instantly re-renders the `Resolved` status pill (RES-09).
 *
 * Errors are never silent: an explicit `onError` pushes an error toast
 * via the Zustand UI store and exposes `mutation.error` to call sites so
 * they can render an inline `<ErrorState>` banner.
 */
export function useResolveIncident(reference: string) {
  const qc = useQueryClient();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  return useMutation<
    Awaited<ReturnType<typeof resolverApi.resolve>>,
    AxiosError<ValidationProblemPayload>,
    { resolutionNote?: string | null }
  >({
    mutationFn: (body) => resolverApi.resolve(reference, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resolver', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['resolver', 'assignment', reference] });
      // Cross-persona incident detail — drives the header status badge in
      // <IncidentDetailLayout/> so the "Resolved" pill renders immediately.
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
      pushToast({
        tone: 'success',
        title: 'Incident resolved',
        description: `Reference ${reference} has been marked Resolved.`,
      });
    },
    onError: (err) => {
      const status = err.response?.status;
      const detail = describeAxiosError(err);
      pushToast({
        tone: 'error',
        title: status ? `Resolve failed (HTTP ${status})` : 'Resolve failed',
        description: detail,
      });
      // eslint-disable-next-line no-console -- surface to dev console for triage
      console.error('[useResolveIncident] failure', { reference, status, detail, err });
    },
  });
}

/** PRD RES-08 — escalate. Mirrors useResolveIncident's error surfacing. */
export function useEscalateAssignment(reference: string) {
  const qc = useQueryClient();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  return useMutation<
    Awaited<ReturnType<typeof resolverApi.escalate>>,
    AxiosError<ValidationProblemPayload>,
    { reason: string }
  >({
    mutationFn: (body) => resolverApi.escalate(reference, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['resolver', 'assignments'] });
      qc.invalidateQueries({ queryKey: ['resolver', 'assignment', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference] });
      qc.invalidateQueries({ queryKey: ['incident', reference, 'timeline'] });
      qc.invalidateQueries({ queryKey: ['governance', 'counters'] });
      qc.invalidateQueries({ queryKey: ['governance', 'dashboard-summary'] });
      pushToast({
        tone: 'success',
        title: 'Incident escalated',
        description: `Reference ${reference} has been escalated.`,
      });
    },
    onError: (err) => {
      const status = err.response?.status;
      const detail = describeAxiosError(err);
      pushToast({
        tone: 'error',
        title: status ? `Escalate failed (HTTP ${status})` : 'Escalate failed',
        description: detail,
      });
      // eslint-disable-next-line no-console -- surface to dev console for triage
      console.error('[useEscalateAssignment] failure', { reference, status, detail, err });
    },
  });
}

/**
 * PRD RES-05 — worker-friendly CAPA owner picker.
 *
 * Backed by `GET /api/v1/resolver/assignable-users`, which returns active
 * Resolvers and Administrators. The list is small and changes rarely; cache
 * for a minute and avoid refetching on focus so we don't flicker the
 * dropdown while the user is typing.
 */
export function useAssignableUsers(opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['resolver', 'assignable-users'],
    queryFn: () => resolverApi.assignableUsers({ take: 200 }),
    enabled: opts?.enabled ?? true,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });
}