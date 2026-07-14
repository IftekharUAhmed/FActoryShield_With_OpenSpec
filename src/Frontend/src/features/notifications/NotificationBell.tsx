import { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Bell,
  CheckCheck,
  ChevronRight,
  Inbox,
  ListChecks,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAppStore, selectUnreadCount, type NotificationItem } from '@/store';
import { cn } from '@/components/ui/cn';
import { Badge } from '@/components/ui';
import type { NotificationSeverity } from '@/services/notifications';

/**
 * Severity → badge tone mapping for the dropdown rows.
 */
const SEVERITY_TONE: Record<NotificationSeverity, 'info' | 'warning' | 'danger'> = {
  Info: 'info',
  Important: 'warning',
  Critical: 'danger',
};

/**
 * Optional kind → lucide icon mapping. Falls back to a generic inbox icon.
 */
const KIND_ICON: Record<string, typeof Inbox> = {
  IncidentSubmitted: Inbox,
  IncidentAssigned: ListChecks,
  InvestigationSaved: ListChecks,
  CorrectiveActionCreated: ListChecks,
  EvidenceUploaded: Inbox,
  EscalationCreated: AlertOctagon,
  IncidentResolved: CheckCheck,
  IncidentClosed: CheckCheck,
  SlaBreach: AlertOctagon,
  SlaWarning: AlertOctagon,
  IncidentReopened: AlertOctagon,
};

const CONNECTION_LABEL: Record<string, string> = {
  idle: 'Idle',
  connecting: 'Connecting…',
  connected: 'Live',
  reconnecting: 'Reconnecting…',
  disconnected: 'Offline',
};

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const delta = Date.now() - ts;
  if (delta < 5_000) return 'just now';
  if (delta < 60_000) return `${Math.round(delta / 1000)}s ago`;
  if (delta < 3_600_000) return `${Math.round(delta / 60_000)}m ago`;
  if (delta < 86_400_000) return `${Math.round(delta / 3_600_000)}h ago`;
  return `${Math.round(delta / 86_400_000)}d ago`;
}

/**
 * Bell icon with live unread dot + dropdown popover listing the latest
 * notifications. Reads strictly from the Zustand notifications slice — no
 * static placeholder data is shown. The dropdown is keyboard-accessible
 * (Escape closes) and click-outside safe.
 */
export function NotificationBell() {
  const items = useAppStore((s) => s.notifications.items);
  const unread = useAppStore(selectUnreadCount);
  const connectionState = useAppStore((s) => s.notifications.connectionState);
  const markAllRead = useAppStore((s) => s.notifications.markAllRead);
  const clear = useAppStore((s) => s.notifications.clear);

  const [open, setOpen] = useState<boolean>(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const showDot = unread > 0;
  const showCountBadge = unread > 9;
  const indicatorLabel = showCountBadge ? '9+' : String(unread);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
        aria-label={
          showDot ? `Notifications, ${unread} unread` : 'Notifications'
        }
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notifications"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {showDot ? (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-white"
          >
            {showCountBadge ? '9+' : indicatorLabel}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-50 mt-2 w-[380px] max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl ring-1 ring-black/5"
        >
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold text-slate-900">
                Notifications
              </span>
              <span
                className={cn(
                  'text-[11px] font-medium',
                  connectionState === 'connected'
                    ? 'text-emerald-600'
                    : connectionState === 'reconnecting' ||
                        connectionState === 'connecting'
                      ? 'text-amber-600'
                      : 'text-slate-500',
                )}
              >
                {CONNECTION_LABEL[connectionState] ?? 'Idle'}
                {connectionState === 'reconnecting' ||
                connectionState === 'connecting' ? (
                  <RefreshCw className="ml-1 inline h-3 w-3 animate-spin" />
                ) : null}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => markAllRead()}
                disabled={unread === 0}
                className="rounded-md p-1.5 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Mark all read"
                title="Mark all read"
              >
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => clear()}
                disabled={items.length === 0}
                className="rounded-md p-1.5 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                aria-label="Clear all"
                title="Clear all"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          <div className="max-h-[420px] overflow-y-auto">
            {items.length === 0 ? (
              <EmptyState connectionState={connectionState} />
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <NotificationRow key={item.id} item={item} />
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function NotificationRow({ item }: { item: NotificationItem }) {
  const Icon = KIND_ICON[item.kind] ?? Inbox;
  const tone = SEVERITY_TONE[item.severity] ?? 'info';
  const ref = item.incidentReference;

  return (
    <li
      className={cn(
        'flex items-start gap-3 px-4 py-3 transition-colors',
        item.unread ? 'bg-slate-50/60' : 'bg-white',
      )}
    >
      <div
        className={cn(
          'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full',
          tone === 'danger'
            ? 'bg-rose-100 text-rose-700'
            : tone === 'warning'
              ? 'bg-amber-100 text-amber-700'
              : 'bg-sky-100 text-sky-700',
        )}
        aria-hidden="true"
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p
            className={cn(
              'truncate text-[13px] leading-snug',
              item.unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700',
            )}
          >
            {item.title}
          </p>
          <Badge tone={tone} className="text-[9px]">
            {item.severity}
          </Badge>
        </div>
        {item.body ? (
          <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-slate-600">
            {item.body}
          </p>
        ) : null}
        <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500">
          <span>{formatRelativeTime(item.occurredAtUtc)}</span>
          {ref ? (
            <>
              <span aria-hidden="true">·</span>
              <a
                href={`/incidents/${ref}`}
                className="inline-flex items-center gap-0.5 font-semibold text-brand-600 hover:text-brand-700"
              >
                {ref}
                <ChevronRight className="h-3 w-3" />
              </a>
            </>
          ) : null}
          {item.unread ? (
            <span
              aria-label="Unread"
              className="ml-auto h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-500"
            />
          ) : null}
        </div>
      </div>
    </li>
  );
}

function EmptyState({
  connectionState,
}: {
  connectionState: string;
}) {
  const isLive = connectionState === 'connected';
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      <Bell
        className={cn(
          'h-6 w-6',
          isLive ? 'text-slate-300' : 'text-slate-400',
        )}
        aria-hidden="true"
      />
      <p className="text-[13px] font-semibold text-slate-700">
        {isLive ? 'No new notifications' : 'You\u2019re offline'}
      </p>
      <p className="max-w-[260px] text-[12px] leading-snug text-slate-500">
        {isLive
          ? 'We\u2019ll alert you here the moment a new event arrives.'
          : 'Reconnect to receive live updates from your team.'}
      </p>
    </div>
  );
}