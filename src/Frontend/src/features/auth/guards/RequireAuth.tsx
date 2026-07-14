import type { PropsWithChildren } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppStore } from '@/store';

export function RequireAuth({ children }: PropsWithChildren) {
  const token = useAppStore((s) => s.auth.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}