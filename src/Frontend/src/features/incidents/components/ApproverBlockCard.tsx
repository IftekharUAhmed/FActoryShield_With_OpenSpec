import { Lock, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardBody, cn } from '@/components/ui';

/**
 * The verbatim error copy displayed to an Approver who reaches a tab they
 * are not authorized to view (Investigation, Root Cause, CAPA, Audit,
 * Linked, Resolution Progress, or Escalation).
 *
 * NOTE: Attachments is NOT a blocked tab — per PRD §8.2 APR-04 / REPORTER.md
 * §6, the Approver MUST be able to inspect reporter-submitted evidence in
 * a strictly READ-ONLY presentation. That tab is therefore allowed in
 * `ALLOWED_INCIDENT_TABS.Approver` and is gated only at the mutation
 * boundary (the upload widget is not mounted for Approver, and the
 * backend POST .../evidence role check rejects Approver).
 *
 * Per APPROVER.md §6.3 the message below must remain byte-identical across
 * translations, modal-vs-page contexts, and across the four enforcement
 * layers (route table / RoleGuard / query hook 403 / backend 403 + audit).
 */
export const APPROVER_BLOCK_MESSAGE =
  'You do not have permission to view the Investigation tab. This section is reserved for Resolvers and Monitoring Governance.';

interface ApproverBlockCardProps {
  /** Optional override; defaults to the canonical message. */
  message?: string;
  /** Where "Return to queue" navigates. Defaults to /approvals. */
  returnTo?: string;
  returnLabel?: string;
  /** Optional small label printed above the message. */
  caption?: string;
  className?: string;
}

/**
 * Polite, branded fallback for the Approver persona on a denied incident
 * detail tab. Rendered inside the <IncidentDetailLayout/> outlet (instead
 * of the actual tab component) when the active persona lacks access.
 *
 * Styling matches the `bg-red-50 border-l-4 border-red-500` directive
 * from FRONTEND_ARCHITECTURE.md §3.3.1.
 */
export function ApproverBlockCard({
  message = APPROVER_BLOCK_MESSAGE,
  returnTo = '/approvals',
  returnLabel = 'Return to queue',
  caption,
  className,
}: ApproverBlockCardProps) {
  return (
    <Card
      role="alert"
      aria-live="polite"
      data-testid="approver-block-card"
      className={cn(
        'border-l-4 border-red-500 border-y border-r border-slate-200 bg-red-50 shadow-sm',
        className,
      )}
    >
      <CardBody className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1 space-y-1">
          {caption ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-red-700">
              {caption}
            </p>
          ) : (
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-red-700">
              Access restricted
            </p>
          )}
          <p className="text-[14px] font-medium leading-relaxed text-slate-900">
            {message}
          </p>
        </div>
        <Link
          to={returnTo}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{returnLabel}</span>
        </Link>
      </CardBody>
    </Card>
  );
}
