import { useEffect, useMemo, useRef, type FormEvent, type ReactNode } from 'react';
import { useAppStore } from '@/store';
import { getDraft, putDraft, type PersistedDraft } from '@/lib/idb';

/* --------------------------------------------------------------------------
 * OfflineAwareForm — wraps a wizard so unfinished payloads persist to
 * IndexedDB whenever the browser is offline (REPORTER.md §9 / REP-04).
 *
 * Behaviour:
 *   1. On submit, we always `e.preventDefault()` — callers wire up their
 *      own submit handler via the `onSubmit` prop.
 *   2. If `navigator.onLine === false` at submit time, we serialise the
 *      wizard's current payload into a draft and hand it to BOTH the
 *      Zustand slice (in-memory mirror) AND IndexedDB (durable store).
 *      We then toast and the wizard's parent component is responsible
 *      for routing the user to /drafts.
 *   3. Auto-save (debounced) persists progress every `autoSaveMs` so a
 *      reload picks up exactly where the worker left off. We never block
 *      on IDB errors — auto-save is best-effort.
 *   4. The offline slice is intentionally a fast in-memory mirror; the
 *      canonical record lives in IndexedDB and the /drafts page reads
 *      straight from there.
 *
 * The component is presentational — it does not own the form schema. The
 * wizard provides the validated `payload` to be persisted, plus a unique
 * `draftId` (cryptographic UUID) used as the IndexedDB key.
 * -------------------------------------------------------------------------- */

export interface OfflineDraftPayload {
  /** Stable identifier used as the IndexedDB key. */
  draftId: string;
  /** Free-form step label (e.g. "Step 3 of 8 · Details"). */
  stepLabel: string;
  /** Wizard payload snapshot — opaque to this component. */
  payload: unknown;
  /** Optional short preview rendered on the drafts page. */
  preview?: string;
  /** Current step ordinal — drives the completeness progress bar. */
  step?: number;
  /** Total step count — denormalised for offline rendering. */
  totalSteps?: number;
  /** Stable idempotency key — re-used on retry. */
  idempotencyKey?: string;
}

export interface OfflineAwareFormProps {
  draftId: string;
  stepLabel: string;
  /** Opaque serialised payload from the wizard form. */
  payload: unknown;
  /** Optional preview line for the drafts listing. */
  preview?: string;
  /** Current step ordinal (1-based). Optional — defaults to 1. */
  step?: number;
  /** Total step count. Optional — defaults to 8. */
  totalSteps?: number;
  /** Auto-save throttle in ms. Defaults to 1500. */
  autoSaveMs?: number;
  /** Submit handler — runs only when online. */
  onSubmit: () => void | Promise<void>;
  /** Disabled state — typically while a step's required validation fails. */
  disabled?: boolean;
  children: ReactNode;
}

export function OfflineAwareForm({
  draftId,
  stepLabel,
  payload,
  preview,
  step,
  totalSteps,
  autoSaveMs = 1500,
  onSubmit,
  disabled,
  children,
}: OfflineAwareFormProps) {
  const addDraft = useAppStore((s) => s.offline.addDraft);
  const mirrorDrafts = useAppStore((s) => s.offline.drafts);
  // Memoised lookup so we only re-read the slice when the mirror list
  // itself changes. The cast keeps us inside OfflineDraft shape.
  const mirrorDraftCreatedAt = useMemo(() => {
    const map: Record<string, string> = {};
    for (const d of mirrorDrafts) map[d.id] = d.createdAt;
    return map;
  }, [mirrorDrafts]);
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const saveTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef<string | null>(null);

  // Hydrate the in-memory mirror with the durable IDB record when we
  // first adopt a draftId. Without this, the very first auto-save would
  // overwrite the persisted `createdAt` with "now" because the mirror
  // would not yet know about the existing row.
  useEffect(() => {
    if (hydratedRef.current === draftId) return;
    hydratedRef.current = draftId;
    if (mirrorDraftCreatedAt[draftId]) return;
    void (async () => {
      try {
        const existing = await getDraft(draftId);
        if (existing) {
          addDraft({
            id: existing.id,
            payload: existing.payload as Record<string, unknown>,
            createdAt: existing.createdAt,
            payloadHash: draftId,
          });
        }
      } catch {
        // IDB unavailable — best-effort. Auto-save will still write
        // through to IDB on the next keystroke.
      }
    })();
  }, [draftId, mirrorDraftCreatedAt, addDraft]);

  // ---- debounced auto-save so reloads resume mid-wizard ----
  useEffect(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      try {
        const now = new Date().toISOString();
        // Preserve the original creation time across auto-saves so the
        // /drafts page surfaces when this draft was first started rather
        // than the time of the most recent keystroke.
        const existing = mirrorDraftCreatedAt[draftId];
        const createdAt = existing ?? now;
        const idbRecord: PersistedDraft = {
          id: draftId,
          stepLabel,
          payload,
          preview,
          step,
          totalSteps,
          createdAt,
          updatedAt: now,
          syncStatus: 'local',
        };
        // IDB write-through (canonical). Fire-and-forget; we don't block the
        // wizard's keystroke path on storage success.
        void putDraft(idbRecord).catch(() => {
          // Swallow — auto-save is best-effort. Explicit submit retries.
        });
        // Keep the in-memory Zustand mirror in sync for legacy readers.
        addDraft({
          id: draftId,
          payload: idbRecord as unknown as Record<string, unknown>,
          createdAt,
          payloadHash: draftId,
        });
      } catch {
        // Silently ignore quota / serialisation errors — auto-save is best
        // effort; explicit submit will re-attempt.
      }
    }, autoSaveMs);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [draftId, stepLabel, payload, preview, step, totalSteps, autoSaveMs, addDraft, mirrorDraftCreatedAt]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (disabled) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      const now = new Date().toISOString();
      const existing = mirrorDraftCreatedAt[draftId];
      const createdAt = existing ?? now;
      const idbRecord: PersistedDraft = {
        id: draftId,
        stepLabel,
        payload,
        preview,
        step,
        totalSteps,
        createdAt,
        updatedAt: now,
        syncStatus: 'local',
      };
      try {
        await putDraft(idbRecord);
      } catch {
        // IDB write failed (quota, private mode). Mirror to Zustand so the
        // user at least sees a row in /drafts for this session.
      }
      addDraft({
        id: draftId,
        payload: idbRecord as unknown as Record<string, unknown>,
        createdAt,
        payloadHash: draftId,
      });
      pushToast({
        tone: 'info',
        title: 'Saved offline',
        description: 'We saved your draft. It will sync when you reconnect.',
      });
      return;
    }
    await onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {children}
    </form>
  );
}

export default OfflineAwareForm;