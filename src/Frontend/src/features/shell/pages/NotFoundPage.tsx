import { Link } from 'react-router-dom';
import { EmptyState, Button } from '@/components/ui';
import { AlertTriangle } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <EmptyState
        icon={<AlertTriangle className="h-12 w-12 text-amber-500" />}
        title="Page not found"
        description="The route you tried to reach does not exist."
        action={
          <Link to="/">
            <Button variant="primary">Go home</Button>
          </Link>
        }
      />
    </div>
  );
}