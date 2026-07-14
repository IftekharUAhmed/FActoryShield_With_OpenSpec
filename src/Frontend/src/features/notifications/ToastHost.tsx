import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  X,
} from 'lucide-react';
import { useAppStore, type Toast } from '@/store';
import { cn } from '@/components/ui/cn';

const TONE_ICON: Record<Toast['tone'], typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

const TONE_CLASSES: Record<Toast['tone'], string> = {
  info: 'border-sky-200 bg-sky-50 text-sky-900',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
};

const AUTO_DISMISS_MS: Record<Toast['tone'], number | null> = {
  info: 4500,
  success: 3500,
  warning: 6000,
  error: null, // error toasts are sticky — operator must dismiss
};

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const Icon = TONE_ICON[toast.tone] ?? Info;
  const dismissAfter = AUTO_DISMISS_MS[toast.tone];

  useEffect(() => {
    if (dismissAfter === null) return;
    const handle = window.setTimeout(() => onDismiss(toast.id), dismissAfter);
    return () => window.clearTimeout(handle);
  }, [toast.id, dismissAfter, onDismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-auto flex w-[320px] items-start gap-3 rounded-lg border px-3.5 py-3 shadow-sm ring-1 ring-black/5',
        TONE_CLASSES[toast.tone],
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold leading-snug">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-[12px] leading-snug opacity-90">{toast.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Renders the toast queue from the UI slice.
 *
 * Mounted once at the application root (alongside <NotificationProvider/>)
 * so every screen surfaces live events without the screen needing its own
 * toast machinery.
 */
export function ToastHost() {
  const toasts = useAppStore((s) => s.ui.toasts);
  const dismiss = useAppStore((s) => s.ui.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      aria-label="Notifications"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
      ))}
    </div>
  );
}