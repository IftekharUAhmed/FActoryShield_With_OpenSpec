import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/features/admin/api/admin.api';

/**
 * PRD GOV-09 / §11 — Users table on the Administration panel.
 * Cached for 30s; the page is informational, not real-time, and every admin
 * write (create factory, deactivate user) must invalidate these keys.
 */
export function useAdminUsers(opts?: { take?: number }) {
  return useQuery({
    queryKey: ['admin', 'users', opts?.take ?? 50],
    queryFn: () => adminApi.listUsers({ take: opts?.take ?? 50 }),
    staleTime: 30_000,
  });
}

/** Factories table — `GET /api/v1/admin/factories`. */
export function useAdminFactories(opts?: { includeInactive?: boolean }) {
  return useQuery({
    queryKey: ['admin', 'factories', opts?.includeInactive ?? false],
    queryFn: () => adminApi.listFactories({ includeInactive: opts?.includeInactive ?? false }),
    staleTime: 30_000,
  });
}