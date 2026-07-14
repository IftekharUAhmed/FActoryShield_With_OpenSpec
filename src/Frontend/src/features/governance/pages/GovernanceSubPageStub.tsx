import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardBody } from '@/components/ui';
import { PersonaPill } from '@/features/shell/components/PersonaPill';

interface GovernanceSubPageStubProps {
  title: string;
  description: string;
  upcomingItems?: ReactNode;
  /** Optional return-to path. Defaults to /governance. */
  backTo?: string;
}

/**
 * Generic stub for /governance/* sub-routes that need to exist for the
 * 5-role navigation contract but whose rich UI lands in a later phase
 * (Phase 3+ per the GOVERNANCE.md blueprint).
 */
export function GovernanceSubPageStub({
  title,
  description,
  upcomingItems,
  backTo = '/governance',
}: GovernanceSubPageStubProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Governance · {title}
            </p>
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="max-w-2xl text-[13px] leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
          <PersonaPill persona="MonitoringGovernance" />
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-3 p-6">
          <h2 className="text-[14px] font-semibold tracking-tight text-slate-900">
            What ships here next
          </h2>
          {upcomingItems ? (
            <ul className="ml-4 list-disc space-y-1 text-[13px] leading-relaxed text-slate-600">
              {upcomingItems}
            </ul>
          ) : (
            <p className="text-[13px] text-slate-500">
              Detailed widgets land in Phase 3+ once the Governance surface
              is approved.
            </p>
          )}
        </CardBody>
      </Card>

      <Link
        to={backTo}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-brand-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Governance home
      </Link>
    </div>
  );
}

export default GovernanceSubPageStub;
