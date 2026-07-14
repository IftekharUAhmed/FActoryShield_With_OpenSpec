import type { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppStore } from '@/store';
import type { Persona } from '@/store/slices/auth.slice';

interface RoleGuardProps extends PropsWithChildren {
  roles: Persona[];
  /** Optional fallback element. Defaults to <Navigate to="/" />. */
  fallback?: React.ReactNode;
}

/**
 * Renders children only if the active persona is in `roles`.
 * Re-routes to `/` otherwise.
 */
export function RoleGuard({ roles, children, fallback }: RoleGuardProps) {
  const active = useAppStore((s) => s.persona.active);
  if (!active) return <Navigate to="/login" replace />;
  if (!roles.includes(active)) {
    return <>{fallback ?? <Navigate to="/" replace />}</>;
  }
  return <>{children}</>;
}