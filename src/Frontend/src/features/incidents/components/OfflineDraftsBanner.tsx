import { Link } from 'react-router-dom';
import { CloudOff } from 'lucide-react';
import { useAppStore } from '@/store';

/**
 * Sticky banner above the AppShell. Appears only when:
 *   • there are unsynced offline drafts, or
 *   • the browser is currently offline.
 */
export function OfflineDraftsBanner() {
  const drafts = useAppStore((s) => s.offline.drafts);
  const isOnline = useAppStore((s) => s.offline.isOnline);

  if (drafts.length === 0 && isOnline) return null;

  const message = !isOnline
    ? 'You are offline. Reports will be queued locally and synced when connectivity returns.'
    : `${drafts.length} draft${drafts.length === 1 ? '' : 's'} pending sync.`;

  return (
    <div className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      <div className="flex items-center gap-2">
        <CloudOff className="h-4 w-4" />
        <span>{message}</span>
      </div>
      <Link to="/drafts" className="text-xs font-medium underline">
        Review drafts
      </Link>
    </div>
  );
}