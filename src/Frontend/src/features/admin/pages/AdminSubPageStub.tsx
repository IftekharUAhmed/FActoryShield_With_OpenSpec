import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardBody } from '@/components/ui';
import { PersonaPill } from '@/features/shell/components/PersonaPill';

interface AdminSubPageStubProps {
  /** Page title shown in the breadcrumb-style header. */
  title: string;
  /** Page description rendered below the title. */
  description: string;
  /** Optional list of <li/> bullet children for the "What ships next" card. */
  upcomingItems?: ReactNode;
  /** Optional return-to path for the back link. Defaults to /admin. */
  backTo?: string;
}

/**
 * Generic stub page used for /admin/* sub-routes that need to exist for
 * routing/navigation scaffolding but whose detailed UI lands in a later
 * phase (Phase 3 onwards per the SYSTEM_ADMIN.md blueprint).
 */
export function AdminSubPageStub({
  title,
  description,
  upcomingItems,
  backTo = '/admin',
}: AdminSubPageStubProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              System Admin · {title}
            </p>
            <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="max-w-2xl text-[13px] leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
          <PersonaPill persona="SystemAdmin" />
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
              Detailed widgets land in Phase 3+ once the System Admin
              surface is approved.
            </p>
          )}
        </CardBody>
      </Card>

      <Link
        to={backTo}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-brand-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to System Admin home
      </Link>
    </div>
  );
}

export default AdminSubPageStub;
