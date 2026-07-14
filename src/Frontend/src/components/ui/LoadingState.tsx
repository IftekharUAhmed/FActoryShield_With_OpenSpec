import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export function LoadingState({ className, label = 'Loading…' }: { className?: string; label?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-2 py-8 text-sm text-slate-500', className)}>
      <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      <span>{label}</span>
    </div>
  );
}