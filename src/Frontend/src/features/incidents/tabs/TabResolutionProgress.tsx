import { GitBranch } from 'lucide-react';
import { TabPlaceholder } from './TabPlaceholder';

/**
 * Resolution Progress tab — `/incidents/:ref/resolution-progress`.
 *
 * Per RESOLVER.md §9.3 this is the 6-stage pipeline tracker:
 *   Triage → Investigation → Root Cause → CAPA Active → Verification → Closed
 *
 * Wired in Phase 3 (the Resolver-specific `POST /progress` mutation plus
 * the stage-change timeline events land alongside the new RCA + CAPA work).
 */
export function TabResolutionProgress() {
  return (
    <TabPlaceholder
      title="Resolution progress"
      description="Triage → Investigation → Root Cause → CAPA Active → Verification → Closed. Each stage jump is recorded in the audit timeline."
      apiHint="POST /api/v1/resolver/assignments/{ref}/progress"
      icon={<GitBranch className="h-10 w-10" />}
    />
  );
}

export default TabResolutionProgress;
