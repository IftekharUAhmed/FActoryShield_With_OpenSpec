import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ListChecks, Plus, Hand, CheckCircle2, Lock, TrendingUp, Sparkles, type LucideIcon } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, Select, LoadingState, ErrorState, EmptyState, cn } from '@/components/ui';
import {
  useAssignmentDetail,
  useAssignableUsers,
  useCreateCorrectiveAction,
} from '@/features/resolver/hooks/useResolver';
import { useIncident } from '@/features/incidents/hooks/useIncidents';
import { CapaStatus, IncidentStatus, SEVERITY_LABELS, Severity } from '@/lib/enums';
import { useAppStore } from '@/store';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

interface Column {
  status: CapaStatus;
  title: string;
  description: string;
  tone: 'neutral' | 'info' | 'success' | 'warning';
  locked?: boolean;
}

const COLUMNS: Column[] = [
  { status: CapaStatus.Open,       title: 'Open',        description: 'Newly created CAPAs awaiting action.', tone: 'neutral' },
  { status: CapaStatus.InProgress, title: 'In progress', description: 'Owner is actively working the action.', tone: 'info' },
  { status: CapaStatus.Completed,  title: 'Done',        description: 'Owner marked complete; pending verification.', tone: 'success' },
  { status: CapaStatus.Verified,   title: 'Verified',    description: 'Locked · verified by Approver or Governance.', tone: 'success', locked: true },
];

/**
 * PRD RES-05 / §3.5 — CAPA Kanban board.
 *
 * Backend currently exposes:
 *   - GET  /api/v1/resolver/assignments/{ref}      — rollup counts
 *   - POST /api/v1/resolver/assignments/{ref}/corrective-actions — create
 *   - GET  /api/v1/resolver/assignable-users        — owner picker
 *
 * The Kanban renders 4 columns with live counts derived from the
 * assignment rollup. The Verified column stays locked (PRD RES-09) —
 * verification is owned by Approver / Governance, not the Resolver persona.
 */
export function TabCapa() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error, refetch } = useAssignmentDetail(ref);
  const incidentQuery = useIncident(ref);
  const create = useCreateCorrectiveAction(ref ?? '');
  const assignable = useAssignableUsers();
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [priority, setPriority] = useState<Severity>(Severity.Medium);
  const [verificationMethod, setVerificationMethod] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const ownerOptions = (assignable.data ?? []).map((u) => ({
    value: u.id,
    label: u.displayName || u.username,
  }));

  const incidentStatus: number | undefined = incidentQuery.data?.status;
  const lockedStatuses: number[] = useMemo(
    () => [IncidentStatus.Resolved, IncidentStatus.Closed, IncidentStatus.Rejected],
    [],
  );
  const isLockedByStatus = lockedStatuses.includes(incidentStatus as number);
  const lockedStatusLabel =
    incidentStatus === IncidentStatus.Resolved ? 'Resolved'
    : incidentStatus === IncidentStatus.Closed ? 'Closed'
    : incidentStatus === IncidentStatus.Rejected ? 'Rejected'
    : 'a terminal state';
  const lockedReason =
    `Cannot create a CAPA — the incident is already ${lockedStatusLabel}. `
    + 'Resolve and rejection are terminal workflow states that lock corrective actions.';

  const titleTrimmed = title.trim();
  const ownerTrimmed = ownerId.trim();

  const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const ownerIsGuid = GUID_RE.test(ownerTrimmed);

  let parsedCost: number | null = null;
  let costError: string | null = null;
  const costRaw = estimatedCost.trim();
  if (costRaw !== '') {
    const n = Number(costRaw);
    if (!Number.isFinite(n)) costError = 'Estimated cost must be a number.';
    else if (n < 0) costError = 'Estimated cost cannot be negative.';
    else parsedCost = n;
  }

  let parsedDueAtUtc: string | null = null;
  let dueAtError: string | null = null;
  const dueAtRaw = dueAt.trim();
  if (dueAtRaw !== '') {
    let d = new Date(dueAtRaw);
    if (Number.isNaN(d.getTime())) {
      dueAtError = 'Due date is not a valid date.';
    } else {
      if (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0) {
        d = new Date(d.getTime() + (23 * 60 * 60 * 1000) + (59 * 60 * 1000) + (59 * 1000));
      }
      if (d.getTime() <= Date.now()) {
        dueAtError = 'Due date must be in the future.';
      } else {
        parsedDueAtUtc = d.toISOString();
      }
    }
  }

  const knownSeverities = new Set<number>([
    Severity.Low,
    Severity.Medium,
    Severity.High,
    Severity.Critical,
  ]);
  const priorityIsKnown = knownSeverities.has(priority as number);

  const titleTooLong = titleTrimmed.length > 255;

  const clientErrors: string[] = [];
  if (!titleTrimmed) clientErrors.push('Title is required.');
  else if (titleTooLong) clientErrors.push('Title must be 255 characters or fewer.');
  if (!ownerTrimmed) clientErrors.push('Owner is required.');
  else if (!ownerIsGuid) clientErrors.push('Owner selection is invalid.');
  if (!priorityIsKnown) clientErrors.push('Priority must be Low, Medium, High, or Critical.');
  if (costError) clientErrors.push(costError);
  if (dueAtError) clientErrors.push(dueAtError);

  const isFormValid =
    clientErrors.length === 0 &&
    !isLockedByStatus &&
    !create.isPending &&
    !assignable.isLoading &&
    ownerOptions.length > 0;

  const onCreate = async () => {
    if (isLockedByStatus) {
      pushToast({ tone: 'warning', title: `Incident is ${lockedStatusLabel}`, description: lockedReason });
      return;
    }
    if (clientErrors.length > 0) {
      pushToast({ tone: 'warning', title: 'Cannot save CAPA yet', description: clientErrors.join(' ') });
      return;
    }
    try {
      await create.mutateAsync({
        title: titleTrimmed,
        description: description.trim() || null,
        ownerId: ownerTrimmed,
        priority,
        verificationMethod: verificationMethod.trim() || null,
        estimatedCost: parsedCost,
        dueAtUtc: parsedDueAtUtc,
      });
      setSavedAt(Date.now());
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSavedAt(null), 4000);
      setTitle('');
      setDescription('');
      setOwnerId('');
      setPriority(Severity.Medium);
      setVerificationMethod('');
      setEstimatedCost('');
      setDueAt('');
      void refetch();
    } catch (err) {
      const message = (err as Error)?.message ?? 'Unknown error';
      pushToast({ tone: 'error', title: `Create failed: ${message}` });
    }
  };

  if (error) {
    if (isForbidden(error)) {
      return (
        <Card>
          <CardBody>
            <AccessRestrictedState tabLabel="CAPA" />
          </CardBody>
        </Card>
      );
    }
    return (
      <Card>
        <CardBody>
          <ErrorState message={(error as Error).message || 'Failed to load CAPA rollup.'} />
        </CardBody>
      </Card>
    );
  }

  const total = data?.correctiveActionCount ?? 0;
  const completed = data?.correctiveActionsCompleted ?? 0;
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Heuristic column counts derived from rollup; Verified always 0 in
  // the resolver's own queue because verification is gated behind
  // Approver/Governance.
  const verifiedCount = 0;
  const inProgressCount = Math.max(0, total - completed - verifiedCount);
  const doneCount = Math.max(0, completed - verifiedCount);
  const openCount = Math.max(0, total - inProgressCount - doneCount - verifiedCount);

  const columnCounts: Record<number, number> = {
    [CapaStatus.Open]: openCount,
    [CapaStatus.InProgress]: inProgressCount,
    [CapaStatus.Completed]: doneCount,
    [CapaStatus.Verified]: verifiedCount,
  };

  return (
    <div className="space-y-4">
      {/* ---------------- Rollup summary strip ---------------- */}
      <Card>
        <CardBody className="grid grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-3">
          <RollupTile icon={ListChecks} label="Total CAPAs" value={total} tone="text-slate-700" />
          <RollupTile
            icon={CheckCircle2}
            label="Completed"
            value={`${completed} · ${completionPct}%`}
            tone="text-emerald-700"
          />
          <RollupTile
            icon={TrendingUp}
            label="Pipeline progress"
            value={`${completionPct}%`}
            tone="text-orange-700"
            progress={completionPct}
          />
        </CardBody>
      </Card>

      {/* ---------------- Kanban board ---------------- */}
      <Card>
        <CardHeader className="flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-slate-500" />
            <h2 className="text-[14px] font-semibold text-slate-900">CAPA Board</h2>
            <Badge tone="info">{total} actions</Badge>
          </div>
          <Badge tone="neutral">4 columns</Badge>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <LoadingState label="Loading CAPA rollup…" />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {COLUMNS.map((col) => (
                <KanbanColumn
                  key={col.status}
                  column={col}
                  count={columnCounts[col.status] ?? 0}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {isLockedByStatus ? (
        <Card>
          <CardBody>
            <div className="flex items-start gap-3" role="alert" aria-live="polite">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold text-slate-900">CAPA creation locked</div>
                <div className="mt-1 text-sm text-slate-600">{lockedReason}</div>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {/* ---------------- Create form ---------------- */}
      <Card>
        <CardHeader className="flex items-center gap-2 border-b border-slate-100">
          <Plus className="h-4 w-4 text-slate-500" />
          <h2 className="text-[14px] font-semibold text-slate-900">Create corrective action</h2>
          <Badge tone="brand">
            <Sparkles className="h-3 w-3" /> New
          </Badge>
        </CardHeader>
        <CardBody className="space-y-3">
          <fieldset
            disabled={isLockedByStatus}
            aria-disabled={isLockedByStatus}
            className={isLockedByStatus ? 'pointer-events-none cursor-not-allowed select-none opacity-60' : ''}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Title</span>
                <input
                  type="text"
                  value={title}
                  maxLength={255}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  placeholder="Short summary of the action"
                />
              </label>
              <div>
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Owner</span>
                  <div className="mt-1">
                    {assignable.isLoading ? (
                      <LoadingState label="Loading assignable users…" />
                    ) : assignable.error ? (
                      <ErrorState
                        message={(assignable.error as Error).message || 'Could not load assignable users.'}
                      />
                    ) : ownerOptions.length === 0 ? (
                      <EmptyState
                        icon={<Hand className="h-8 w-8" />}
                        title="No assignable users"
                        description="Ask an administrator to grant the Resolver or Administrator role to a user, then reload."
                      />
                    ) : (
                      <Select
                        options={ownerOptions}
                        value={ownerId}
                        placeholder="Select a user…"
                        aria-label="CAPA owner"
                        onChange={(e) => setOwnerId(e.target.value)}
                      />
                    )}
                  </div>
                </label>
                <p className="mt-1 text-[11px] text-slate-500">
                  Only users with the active Resolver or Administrator role are listed. The underlying user ID is submitted securely.
                </p>
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Description</span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Priority</span>
                <select
                  value={String(priority)}
                  onChange={(e) => setPriority(Number(e.target.value) as Severity)}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                >
                  {Object.entries(SEVERITY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">Due date</span>
                <input
                  type="datetime-local"
                  value={dueAt}
                  min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
                  onChange={(e) => setDueAt(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Estimated cost <span className="text-[10px] text-slate-400">(optional)</span>
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  placeholder="0.00"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Verification method <span className="text-[10px] text-slate-400">(optional)</span>
              </span>
              <input
                type="text"
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                placeholder="e.g. Visual inspection every shift"
              />
            </label>

            {create.isError ? (
              <ErrorState
                message={
                  (create.error as Error)?.message
                    ? `CAPA creation rejected: ${(create.error as Error).message}`
                    : 'CAPA creation was rejected by the server. The corrective action was NOT saved. Please adjust the form and retry.'
                }
                className="rounded-md"
              />
            ) : null}

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span
                className={
                  savedAt
                    ? 'inline-flex items-center gap-1 text-xs font-medium text-emerald-600'
                    : isLockedByStatus
                      ? 'inline-flex items-center gap-1 text-xs font-medium text-amber-700'
                      : 'text-xs text-slate-500'
                }
                role={savedAt ? 'status' : undefined}
                aria-live="polite"
              >
                {savedAt ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    CAPA Created Successfully
                  </>
                ) : isLockedByStatus ? (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Locked — incident is {lockedStatusLabel}.
                  </>
                ) : create.isError ? (
                  'Submission failed — see error above.'
                ) : clientErrors.length > 0 ? (
                  clientErrors[0]
                ) : (
                  'Ready to save.'
                )}
              </span>
              <Button
                onClick={onCreate}
                isLoading={create.isPending}
                disabled={!isFormValid}
                leftIcon={isLockedByStatus ? <Lock className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              >
                {isLockedByStatus ? 'Locked' : 'Create CAPA'}
              </Button>
            </div>
          </fieldset>
        </CardBody>
      </Card>

      {!isLoading && total === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={<ListChecks className="h-10 w-10" />}
              title="No corrective actions yet"
              description="Create the first CAPA above. It will appear in the appropriate column once a per-card endpoint ships."
            />
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}

function RollupTile({
  icon: Icon,
  label,
  value,
  tone,
  progress,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone: string;
  progress?: number;
}) {
  return (
    <div className={cn('flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5')}>
      <span
        className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100', tone)}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className={cn('mt-0.5 text-[18px] font-semibold leading-none tabular-nums', tone)}>
          {value.toLocaleString()}
        </p>
        {typeof progress === 'number' ? (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(100, progress)}%` }} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function KanbanColumn({ column, count }: { column: Column; count: number }) {
  const toneClasses: Record<Column['tone'], string> = {
    neutral: 'border-slate-200 bg-slate-50',
    info: 'border-sky-200 bg-sky-50',
    success: 'border-emerald-200 bg-emerald-50',
    warning: 'border-amber-200 bg-amber-50',
  };
  return (
    <div className={cn('rounded-lg border p-3', toneClasses[column.tone])}>
      <div className="mb-2 flex items-center justify-between">
        <Badge tone={column.tone}>{column.title}</Badge>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          {count}
        </span>
      </div>
      <p className="text-[11px] text-slate-600">{column.description}</p>
      {column.locked ? (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-dashed border-slate-300 bg-white/70 px-2 py-2 text-[11px] font-medium text-slate-500">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Locked read-only · Approver / Governance verify
        </div>
      ) : (
        <div className="mt-3 rounded-md border border-dashed border-slate-300 bg-white/70 px-3 py-6 text-center text-[11px] text-slate-400">
          {count === 0
            ? 'No actions in this column yet.'
            : `${count} action${count === 1 ? '' : 's'} will render here when the per-card list endpoint ships.`}
        </div>
      )}
    </div>
  );
}
