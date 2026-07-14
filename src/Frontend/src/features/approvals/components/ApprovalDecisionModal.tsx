import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  HelpCircle,
  RefreshCcw,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
} from '@/components/ui';
import {
  useApproveIncident,
  useRejectIncident,
} from '@/features/approvals/hooks/useApprovals';
import { useResolvers } from '@/features/approvals/hooks/useResolvers';
import { useAppStore } from '@/store';

// ---------------------------------------------------------------------------
// Validation schemas — mirror the .NET backend contracts:
//   * ApproveApprovalRequest   (Guid ResolverId, string? HandoffNote)         (PR-05)
//   * RejectApprovalRequest    (string Reason)                                (PR-06)
//   * ApproveApprovalCommandValidator limits (handoffNote max 2000 chars)
//   * Anti-quiet-fail UX: empty submits must be blocked inline.
// ---------------------------------------------------------------------------

const GUID_MSG = 'Please pick a Resolver.';

const approveSchema = z.object({
  resolverId: z
    .string({ required_error: GUID_MSG })
    .min(1, GUID_MSG)
    .uuid({ message: GUID_MSG }),
  handoffNote: z
    .string()
    .max(2000, 'Handoff note is too long (max 2000 characters).')
    .optional()
    .or(z.literal('')),
});

const REASON_MIN = 20;
const REASON_MSG = `Rejection reason must be at least ${REASON_MIN} characters.`;

const rejectSchema = z.object({
  reason: z
    .string({ required_error: REASON_MSG })
    .trim()
    .min(REASON_MIN, { message: REASON_MSG })
    .max(2000, 'Rejection reason is too long (max 2000 characters).'),
});

type ApproveFormValues = z.infer<typeof approveSchema>;
type RejectFormValues = z.infer<typeof rejectSchema>;

interface ApprovalDecisionModalProps {
  kind: 'approve' | 'reject';
  reference: string;
  onClose: () => void;
}

/**
 * PRD APR-05 / APR-06 — single modal covering both Approve and Reject.
 *
 * Approval flow (Figma):
 *   1. Compose step: pick a Resolver + optional handoff note.
 *   2. Confirm step: explicit "Are you sure?" panel showing the
 *      exact payload that will be sent (anti-accidental-click).
 *   3. Submit: POST /api/v1/approvals/{ref}/approve.
 *
 * Rejection flow:
 *   1. Compose step: mandatory reason (≥ 20 chars per PRD APR-06).
 *   2. Confirm step: explicit "Are you sure?" panel echoing back the
 *      reason text and the incident reference.
 *   3. Submit: POST /api/v1/approvals/{ref}/reject.
 *
 * In addition, the modal exposes stub primary-action buttons for the
 * future "Request Info" (APR-07) and "Reassign" (APR-08) commands.
 * Those endpoints are not implemented yet, so we surface an honest
 * "Coming soon" toast — no silent no-op, no fake success.
 */
export function ApprovalDecisionModal({ kind, reference, onClose }: ApprovalDecisionModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg">
        {kind === 'approve' ? (
          <ApproveForm reference={reference} onClose={onClose} />
        ) : (
          <RejectForm reference={reference} onClose={onClose} />
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Approve form
// ---------------------------------------------------------------------------

function ApproveForm({ reference, onClose }: { reference: string; onClose: () => void }) {
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const approve = useApproveIncident();
  const resolvers = useResolvers();
  const [step, setStep] = useState<'compose' | 'confirm'>('compose');

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
    setValue,
    watch,
    getValues,
  } = useForm<ApproveFormValues>({
    resolver: zodResolver(approveSchema),
    mode: 'onChange',
    defaultValues: { resolverId: '', handoffNote: '' },
  });

  const resolverIdValue = watch('resolverId');

  // Reset form state when the modal opens for a different reference.
  useEffect(() => {
    setValue('resolverId', '', { shouldValidate: false });
    setValue('handoffNote', '', { shouldValidate: false });
    setStep('compose');
  }, [reference, setValue]);

  const requestInfoSoon = () => {
    pushToast({
      tone: 'info',
      title: 'Request Info · coming soon',
      description: 'The Request-Info flow (APR-07) ships in a follow-up release.',
    });
  };

  const reassignSoon = () => {
    pushToast({
      tone: 'info',
      title: 'Reassign · coming soon',
      description: 'The reassign-to-another-Approver flow (APR-08) ships in a follow-up release.',
    });
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await approve.mutateAsync({
        reference,
        resolverId: values.resolverId,
        handoffNote:
          values.handoffNote && values.handoffNote.trim().length > 0
            ? values.handoffNote.trim()
            : null,
      });
      pushToast({ tone: 'success', title: `Approved ${reference}` });
      onClose();
    } catch (err) {
      pushToast({ tone: 'error', title: `Approve failed: ${(err as Error).message}` });
      setStep('compose');
    }
  });

  const resolverOptions = (resolvers.data ?? []).map((r) => ({
    value: r.id,
    label: r.displayName || r.username,
  }));

  const selectedResolver =
    resolverOptions.find((r) => r.value === resolverIdValue)?.label ?? null;

  if (step === 'confirm') {
    const v = getValues();
    const notePreview =
      v.handoffNote && v.handoffNote.trim().length > 0
        ? v.handoffNote.trim().slice(0, 240)
        : '(none — proceed without a handoff note)';
    return (
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Confirm approval · <span className="font-mono">{reference}</span>
              </h3>
            </div>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
              type="button"
            >
              ×
            </button>
          </div>

          <p className="text-[12.5px] text-slate-600">
            You are about to approve this incident and assign it to the Resolver
            below. The status will transition to <strong>Assigned</strong> and a
            timeline event will be appended.
          </p>

          <dl className="space-y-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[12px]">
            <div className="flex justify-between gap-3">
              <dt className="font-medium text-slate-500">Resolver</dt>
              <dd className="text-right font-semibold text-slate-900">
                {selectedResolver ?? '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="font-medium text-slate-500">Handoff note</dt>
              <dd
                className="max-w-[60%] whitespace-pre-wrap text-right text-slate-700"
                title={v.handoffNote ?? ''}
              >
                {notePreview}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
              onClick={() => setStep('compose')}
              disabled={approve.isPending}
            >
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={approve.isPending || isSubmitting}
                onClick={() => onSubmit()}
                leftIcon={<Check className="h-3.5 w-3.5" />}
              >
                Confirm &amp; approve
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Approve &amp; assign · <span className="font-mono">{reference}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
            type="button"
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSubmit(() => setStep('confirm'))}
          className="space-y-3"
          noValidate
        >
          <div>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">Resolver</span>
              <div className="mt-1">
                {resolvers.isLoading ? (
                  <LoadingState label="Loading resolvers…" />
                ) : resolvers.error ? (
                  <ErrorState
                    message={
                      (resolvers.error as Error).message || 'Could not load resolvers.'
                    }
                  />
                ) : resolverOptions.length === 0 ? (
                  <EmptyState
                    icon={<HelpCircle className="h-8 w-8" />}
                    title="No active Resolvers"
                    description="Ask an administrator to assign the Resolver role to a user, then try again."
                  />
                ) : (
                  <Select
                    {...register('resolverId')}
                    options={resolverOptions}
                    placeholder="Select a Resolver…"
                    aria-label="Resolver"
                    value={resolverIdValue ?? ''}
                    onChange={(e) =>
                      setValue('resolverId', e.target.value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                  />
                )}
              </div>
            </label>
            {errors.resolverId ? (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.resolverId.message}
              </p>
            ) : null}
            <p className="mt-1 text-[11px] text-slate-500">
              Only users with the active Resolver role are listed. The underlying
              user ID is submitted securely.
            </p>
          </div>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              Handoff note (optional)
            </span>
            <textarea
              {...register('handoffNote')}
              rows={3}
              placeholder="Anything the Resolver should know before they start the investigation…"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            {errors.handoffNote ? (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.handoffNote.message}
              </p>
            ) : null}
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                leftIcon={<HelpCircle className="h-3.5 w-3.5" />}
                onClick={requestInfoSoon}
                aria-label="Request info placeholder"
              >
                Request Info
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                leftIcon={<RefreshCcw className="h-3.5 w-3.5" />}
                onClick={reassignSoon}
                aria-label="Reassign placeholder"
              >
                Reassign
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  !isValid || resolvers.isLoading || resolverOptions.length === 0
                }
                leftIcon={<Check className="h-3.5 w-3.5" />}
              >
                Continue
              </Button>
            </div>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Reject form
// ---------------------------------------------------------------------------

function RejectForm({ reference, onClose }: { reference: string; onClose: () => void }) {
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const reject = useRejectIncident();
  const [step, setStep] = useState<'compose' | 'confirm'>('compose');

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting },
    setValue,
    getValues,
  } = useForm<RejectFormValues>({
    resolver: zodResolver(rejectSchema),
    mode: 'onChange',
    defaultValues: { reason: '' },
  });

  useEffect(() => {
    setValue('reason', '', { shouldValidate: false });
    setStep('compose');
  }, [reference, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await reject.mutateAsync({ reference, reason: values.reason });
      pushToast({ tone: 'success', title: `Rejected ${reference}` });
      onClose();
    } catch (err) {
      pushToast({ tone: 'error', title: `Reject failed: ${(err as Error).message}` });
      setStep('compose');
    }
  });

  if (step === 'confirm') {
    const v = getValues();
    const reasonPreview =
      v.reason && v.reason.trim().length > 0
        ? v.reason.trim().slice(0, 320)
        : '(empty)';
    return (
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Confirm rejection · <span className="font-mono">{reference}</span>
              </h3>
            </div>
            <button
              onClick={onClose}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
              type="button"
            >
              ×
            </button>
          </div>

          <p className="text-[12.5px] text-slate-600">
            You are about to reject this incident. The Reporter will be notified
            with the reason below and the status will move to <strong>Rejected</strong>.
            This action is logged to the immutable audit timeline.
          </p>

          <dl className="space-y-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-[12px]">
            <dt className="font-medium text-rose-700">Rejection reason</dt>
            <dd
              className="whitespace-pre-wrap text-slate-800"
              title={v.reason ?? ''}
            >
              {reasonPreview}
            </dd>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
              onClick={() => setStep('compose')}
              disabled={reject.isPending}
            >
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={reject.isPending || isSubmitting}
                onClick={() => onSubmit()}
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Confirm &amp; reject
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <X className="h-4 w-4 text-red-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Reject incident · <span className="font-mono">{reference}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
            type="button"
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSubmit(() => setStep('confirm'))}
          className="space-y-3"
          noValidate
        >
          <label className="block">
            <span className="text-sm font-medium text-slate-700">
              Rejection reason
              <span className="ml-1 text-xs font-normal text-slate-500">
                (required, min {REASON_MIN} characters)
              </span>
            </span>
            <textarea
              {...register('reason')}
              rows={4}
              placeholder="Explain why this incident is being rejected…"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
            {errors.reason ? (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {errors.reason.message}
              </p>
            ) : null}
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              leftIcon={<HelpCircle className="h-3.5 w-3.5" />}
              onClick={() =>
                pushToast({
                  tone: 'info',
                  title: 'Request Info · coming soon',
                  description:
                    'The Request-Info flow (APR-07) ships in a follow-up release.',
                })
              }
              aria-label="Request info placeholder"
            >
              Request Info
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={!isValid}
                leftIcon={<X className="h-3.5 w-3.5" />}
              >
                Continue
              </Button>
            </div>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
