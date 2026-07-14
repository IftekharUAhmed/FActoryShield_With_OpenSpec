import { useParams } from 'react-router-dom';
import { Link2 } from 'lucide-react';
import { Card, CardBody, CardHeader, Badge } from '@/components/ui';

/**
 * Linked incidents tab — cross-references to related incidents / CAPAs /
 * escalations / disputes. Future endpoint: `GET /api/v1/incidents/{ref}/links`.
 */
export function TabLinked() {
  const { ref } = useParams<{ ref: string }>();
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Linked incidents</h2>
        </div>
        <Badge tone="info">Future · GET /api/v1/incidents/{ref}/links</Badge>
      </CardHeader>
      <CardBody>
        <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-6 text-center text-sm text-slate-500">
          No linked entities yet — links appear here once related incidents, escalations, or disputes are recorded.
        </p>
      </CardBody>
    </Card>
  );
}