import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CloudOff,
  CloudUpload,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
  Play,
  FileText,
  X,
} from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  Badge,
  Button,
  LoadingState,
  ErrorState,
  EmptyState,
  cn,
} from '@/components/ui';
import { useAppStore } from '@/store';
import { incidentsApi } from '@/features/incidents/api/incidents.api';
import {
  deleteDraft,
  getAllDrafts,
  putDraft,
  type DraftSyncStatus,
  type PersistedDraft,
} from '@/lib/idb';
import type { IncidentCategory, Severity } from '@/lib/enums';

/* --------------------------------------------------------------------------
 * Offline Drafts page (REPORTER.md §9 — REP-04 / REP-09).
 *
 * Reads drafts straight from IndexedDB (`factoryshield_drafts_db.drafts`).
 * The in-memory Zustand mirror is intentionally NOT the source of truth
 * because reloads would lose work — IDB persists across page loads.
 *
 * Each row exposes:
 *   • Resume  — navigates back to the wizard with the original draftId so
 *               the OfflineAwareForm re-hydrates and auto-saves continue.
 *   • Sync    — POSTs the wizard payload to /api/v1/incidents using the
 *               stored idempotency key. On 2xx, the row is removed. On
 *               failure, the row's `syncStatus` flips to 'failed'.
 *   • Delete  — removes the row from both IDB and the in-memory mirror.
 *
 * The online/offline banner at the top mirrors `navigator.onLine` so the
 * user knows whether the Sync button will succeed.
 * -------------------------------------------------------------------------- */

interface DraftRow extends PersistedDraft {
  /** Convenience derived fields for the UI. */
  title: string;
  completenessPct: number;
}

function deriveTitle(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const p = payload as Record<string, unknown>;
  const explicit = typeof p.shortTitle === 'string' ? p.shortTitle.trim() : '';
  if (explicit) return explicit;
  const description = typeof p.description === 'string' ? p.description.trim() : '';
  if (description) return description.slice(0, 80);
  const typeLabel = typeof p.typeLabel === 'string' ? p.typeLabel.trim() : '';
  if (typeLabel) return typeLabel;
  return fallback;
}

function deriveCompleteness(step: number | undefined, total: number | undefined): number {
  const s = typeof step === 'number' && step > 0 ? step : 1;
  const t = typeof total === 'number' && total > 0 ? total : 8;
  if (s >= t) return 100;
  return Math.max(0, Math.min(100, Math.round((s / t) * 100)));
}

function toRow(d: PersistedDraft): DraftRow {
  const fallback = `Draft ${d.id.slice(0, 8)}`;
  return {
    ...d,
    title: d.preview && d.preview.trim().length > 0 ? d.preview : deriveTitle(d.payload, fallback),
    completenessPct: deriveCompleteness(d.step, d.totalSteps),
  };
}

export function OfflineDraftsPage() {
  const navigate = useNavigate();
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const mirrorRemoveDraft = useAppStore((s) => s.offline.removeDraft);

  const [rows, setRows] = useState<DraftRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [syncingIds, setSyncingIds] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<DraftRow | null>(null);

  const pendingCount = useMemo(
    () => rows.filter((row) => row.syncStatus === 'local').length,
    [rows],
  );
  const failedCount = useMemo(
    () => rows.filter((row) => row.syncStatus === 'failed').length,
    [rows],
  );
  const lastSavedAt = useMemo(() => {
    const timestamps = rows
      .map((row) => new Date(row.updatedAt).getTime())
      .filter(Number.isFinite);
    return timestamps.length > 0 ? new Date(Math.max(...timestamps)) : null;
  }, [rows]);
  const syncAllPending = Object.values(syncingIds).some(Boolean);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const drafts = await getAllDrafts();
      setRows(drafts.map(toRow));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to read offline drafts from storage.',
      );
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  async function handleDelete(id: string) {
    try {
      await deleteDraft(id);
      mirrorRemoveDraft(id);
      setRows((cur) => cur.filter((r) => r.id !== id));
      pushToast({ tone: 'info', title: 'Draft discarded' });
    } catch (err) {
      pushToast({
        tone: 'warning',
        title: 'Could not discard draft',
        description: err instanceof Error ? err.message : 'Storage error.',
      });
    }
  }

  async function handleSyncAll() {
    if (!isOnline) {
      pushToast({
        tone: 'warning',
        title: 'You are offline',
        description: 'Reconnect to the network to sync drafts.',
      });
      return;
    }
    const pending = rows.filter((row) => row.syncStatus !== 'synced');
    for (const row of pending) {
      // Sequential to avoid racing the server's per-incident idempotency
      // window and to keep failure messaging attributable per draft.
      // eslint-disable-next-line no-await-in-loop
      await handleSync(row.id);
    }
  }

  async function handleSync(id: string) {
    const target = rows.find((r) => r.id === id);
    if (!target) return;
    if (!isOnline) {
      pushToast({
        tone: 'warning',
        title: 'You are offline',
        description: 'Reconnect to the network and try syncing again.',
      });
      return;
    }
    const payload = target.payload as Record<string, unknown> | undefined;
    if (!payload) {
      pushToast({
        tone: 'warning',
        title: 'Cannot sync empty draft',
        description: 'Resume the draft and complete at least the first four steps.',
      });
      return;
    }
    // Helper: UUID validator mirrored from the wizard. Used to filter the
    // optional GUID fields (departmentId, lineId, areaId, machineId,
    // qrCodeId) so a free-text shortcode does not cause a 400 when the
    // server tries to bind it to a Guid?.
    const looksLikeUuid = (val: unknown): val is string => {
      if (typeof val !== 'string') return false;
      const v = val.trim();
      if (!v) return false;
      return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(v);
    };

    setSyncingIds((s) => ({ ...s, [id]: true }));
    try {
      const result = await incidentsApi.create({
        factoryId: String(payload.factoryId ?? ''),
        category: (payload.category as IncidentCategory | undefined) ?? (0 as IncidentCategory),
        severity: (payload.severity as Severity | undefined) ?? (0 as Severity),
        observedAtUtc:
          typeof payload.observedAtUtc === 'string'
            ? payload.observedAtUtc
            : new Date().toISOString(),
        description: String(payload.description ?? ''),
        // Optional GUID fields — explicit null when missing or malformed.
        departmentId: looksLikeUuid(payload.departmentId) ? (payload.departmentId as string).trim() : null,
        lineId: looksLikeUuid(payload.lineId) ? (payload.lineId as string).trim() : null,
        areaId: looksLikeUuid(payload.areaId) ? (payload.areaId as string).trim() : null,
        machineId: looksLikeUuid(payload.machineId) ? (payload.machineId as string).trim() : null,
        qrCodeId: looksLikeUuid(payload.qrCodeId) ? (payload.qrCodeId as string).trim() : null,
        // Optional string fields — explicit null when blank.
        locationText:
          typeof payload.locationText === 'string' && payload.locationText.trim()
            ? payload.locationText.trim()
            : null,
        isConfidential: Boolean(payload.isConfidential ?? payload.confidential ?? false),
        idempotencyKey: target.idempotencyKey ?? target.id,
        affectedPersonReference:
          typeof payload.affectedPersonReference === 'string' &&
          payload.affectedPersonReference.trim()
            ? payload.affectedPersonReference.trim()
            : null,
      });
      // Submission succeeded — purge the draft from IDB and the mirror.
      await deleteDraft(id);
      mirrorRemoveDraft(id);
      setRows((cur) => cur.filter((r) => r.id !== id));
      pushToast({
        tone: 'success',
        title: 'Draft synced',
        description: `Created ${result.reference}. Track it from My Reports.`,
      });
    } catch (err) {
      const message =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
        (err as { message?: string })?.message ??
        'Sync failed.';
      const nowIso = new Date().toISOString();
      try {
        await putDraft({
          ...target,
          syncStatus: 'failed' as DraftSyncStatus,
          lastErrorAtUtc: nowIso,
          updatedAt: nowIso,
        });
        setRows((cur) =>
          cur.map((r) =>
            r.id === id
              ? { ...r, syncStatus: 'failed' as DraftSyncStatus, lastErrorAtUtc: nowIso }
              : r,
          ),
        );
      } catch {
        // If we cannot update the row we still surface the toast.
      }
      pushToast({
        tone: 'warning',
        title: 'Sync failed',
        description: message,
      });
    } finally {
      setSyncingIds((s) => ({ ...s, [id]: false }));
    }
  }

  function handleResume(id: string) {
    // The wizard reads `draftId` from URL to re-hydrate via OfflineAwareForm.
    navigate(`/new?resume=${encodeURIComponent(id)}`);
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Reporter · Offline Drafts
          </p>
          <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-slate-900">
            Offline drafts
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Drafts saved locally on this device. They sync automatically when you reconnect, or you
            can resume any draft to keep editing in the wizard.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            tone={isOnline ? 'success' : 'warning'}
            className="px-2.5 py-1 text-[11px]"
          >
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3" /> Online
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" /> Offline
              </>
            )}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        </div>
      </header>

      {isOnline ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900">
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4" aria-hidden="true" />
            <div>
              <p className="font-semibold">You are currently ONLINE</p>
              <p className="text-[12.5px]">
                {pendingCount} draft{pendingCount === 1 ? '' : 's'} ready to sync
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<CloudUpload className="h-3.5 w-3.5" />}
            disabled={pendingCount === 0 || syncAllPending}
            isLoading={syncAllPending}
            onClick={() => void handleSyncAll()}
          >
            Sync all now
          </Button>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">You are offline.</p>
            <p className="text-[12.5px]">
              Drafts will keep auto-saving to this device. Sync will resume once the network
              returns.
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-slate-900">Device sync status</h2>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <DeviceStat
              label="Last synced"
              value={lastSavedAt ? formatRelative(lastSavedAt) : 'Never'}
              tone="neutral"
            />
            <DeviceStat
              label="Pending drafts"
              value={pendingCount.toLocaleString()}
              tone={pendingCount > 0 ? 'info' : 'neutral'}
            />
            <DeviceStat
              label="Failed"
              value={failedCount.toLocaleString()}
              tone={failedCount > 0 ? 'danger' : 'neutral'}
            />
            <DeviceStat
              label="Total saved offline"
              value={rows.length.toLocaleString()}
              tone="neutral"
            />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Drafts queue</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {rows.length}
            </span>
          </div>
        </CardHeader>
        <CardBody>
          {loading ? (
            <LoadingState label="Loading drafts…" />
          ) : error ? (
            <ErrorState message={error} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<CloudOff className="h-10 w-10" />}
              title="No offline drafts"
              description="Drafts auto-saved while offline will appear here. Resume any draft to continue editing, or sync it when you are back online."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((row) => {
                const isSyncing = Boolean(syncingIds[row.id]);
                return (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className="truncate text-[14px] font-semibold text-slate-900"
                          title={row.title}
                        >
                          {row.title}
                        </p>
                        <SyncBadge status={row.syncStatus} />
                      </div>
                      <p className="text-[12px] text-slate-500">
                        {row.stepLabel} · updated{' '}
                        <time dateTime={row.updatedAt}>
                          {new Date(row.updatedAt).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </time>
                      </p>
                      <div className="space-y-1">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              row.completenessPct >= 100
                                ? 'bg-emerald-500'
                                : row.completenessPct >= 50
                                  ? 'bg-brand-500'
                                  : 'bg-amber-500',
                            )}
                            style={{ width: `${row.completenessPct}%` }}
                          />
                        </div>
                        <p className="text-[11px] font-medium text-slate-500">
                          {row.completenessPct}% complete · {row.step ?? 1} / {row.totalSteps ?? 8} steps
                        </p>
                      </div>
                      {row.syncStatus === 'failed' && row.lastErrorAtUtc ? (
                        <p className="text-[11.5px] text-rose-700">
                          Last sync failed at{' '}
                          {new Date(row.lastErrorAtUtc).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          . Review the wizard and try again.
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => handleResume(row.id)}
                      >
                        Resume
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={
                          <CloudUpload
                            className={isSyncing ? 'h-3.5 w-3.5 animate-pulse' : 'h-3.5 w-3.5'}
                          />
                        }
                        disabled={!isOnline || isSyncing}
                        isLoading={isSyncing}
                        onClick={() => handleSync(row.id)}
                      >
                        Sync now
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`Discard draft ${row.title}`}
                      >
                        <span className="sr-only">Discard</span>
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardBody>
      </Card>

      {deleteTarget ? (
        <DeleteDraftDialog
          row={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            const id = deleteTarget.id;
            setDeleteTarget(null);
            void handleDelete(id);
          }}
        />
      ) : null}
    </div>
  );
}

function SyncBadge({ status }: { status: DraftSyncStatus }) {
  if (status === 'synced') {
    return (
      <Badge tone="success" className="px-2 py-0.5 text-[10.5px]">
        Synced
      </Badge>
    );
  }
  if (status === 'failed') {
    return (
      <Badge tone="danger" className="px-2 py-0.5 text-[10.5px]">
        Failed — retry
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="px-2 py-0.5 text-[10.5px]">
      Saved locally
    </Badge>
  );
}

function DeviceStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'neutral' | 'info' | 'danger';
}) {
  const toneClasses: Record<typeof tone, string> = {
    neutral: 'border-slate-200 bg-slate-50 text-slate-900',
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    danger: 'border-rose-200 bg-rose-50 text-rose-900',
  } as const;
  return (
    <div className={cn('rounded-md border px-3 py-2', toneClasses[tone])}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">{label}</p>
      <p className="mt-1 text-[18px] font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function formatRelative(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function DeleteDraftDialog({
  row,
  onCancel,
  onConfirm,
}: {
  row: DraftRow;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-draft-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      onClick={onCancel}
    >
      <div
        className="flex w-full max-w-md flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 id="delete-draft-title" className="text-sm font-semibold text-slate-900">
              Discard this draft?
            </h2>
            <p className="mt-1 text-[12px] text-slate-500">
              "{row.title}" will be removed from this device. This cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={onConfirm} leftIcon={<Trash2 className="h-3.5 w-3.5" />}>
            Discard draft
          </Button>
        </div>
      </div>
    </div>
  );
}