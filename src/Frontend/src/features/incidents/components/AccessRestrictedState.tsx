import type { AxiosError } from 'axios';
import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/ui';

/**
 * TanStack Query errors are AxiosError instances; we read the HTTP status off
 * `response.status` to distinguish 403 from generic load failures.
 */
export function isForbidden(err: unknown): boolean {
  if (!err) return false;
  const axiosErr = err as AxiosError;
  return axiosErr?.response?.status === 403;
}

/**
 * Polite empty state shown when a lower-privileged persona (e.g. Reporter
 * or Approver) hits a tab whose backend endpoint requires a different role
 * (e.g. Resolver for Investigation/CAPA, Governance for the audit timeline).
 *
 * Replaces the previous behavior of crashing the whole page on a raw 403
 * surfaced through <ErrorState>. Per PRD §15.2 / §12 UX guidance, restricted
 * sections should fail gracefully — never silently, never catastrophically.
 *
 * RBAC note (PRD §5.2 / §5.3): Approvers do NOT have access to Investigation,
 * RCA, or CAPA — those tabs are owned by the assigned Resolver, with
 * Monitoring Governance auditing them downstream. The message below
 * intentionally excludes "Approvers" so the persona is not told they have a
 * permission they do not actually hold.
 */
export function AccessRestrictedState({ tabLabel }: { tabLabel?: string }) {
  return (
    <EmptyState
      icon={<Lock className="h-10 w-10" />}
      title="Access Restricted"
      description={
        tabLabel
          ? `You do not have permission to view the ${tabLabel} tab. This section is reserved for Resolvers and Monitoring Governance.`
          : 'You do not have permission to view this section. This section is reserved for Resolvers and Monitoring Governance.'
      }
    />
  );
}