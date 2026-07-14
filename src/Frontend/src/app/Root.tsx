import { Outlet } from 'react-router-dom';

/**
 * Root layout — pure <Outlet/>. Providers and global error boundaries
 * are wrapped one level up in <AppProviders/> so they don't unmount on
 * route transitions.
 */
export function Root() {
  return <Outlet />;
}