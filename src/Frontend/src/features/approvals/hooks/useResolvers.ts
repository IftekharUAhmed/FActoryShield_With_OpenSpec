import { useQuery } from '@tanstack/react-query';
import { resolversApi } from '@/features/approvals/api/resolvers.api';

/**
 * PRD APR-05 — worker-friendly Resolver picker for the Approve &amp; assign
 * modal. The list is small (active Resolvers only) and changes rarely, so we
 * cache it for a minute and skip refetching on focus.
 */
export function useResolvers(opts?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['approvals', 'resolvers'],
    queryFn: () => resolversApi.list(),
    enabled: opts?.enabled ?? true,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
  });
}