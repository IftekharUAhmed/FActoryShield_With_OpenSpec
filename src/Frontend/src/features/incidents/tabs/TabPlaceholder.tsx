import { Card, CardBody, CardHeader, EmptyState } from '@/components/ui';
import type { ReactNode } from 'react';

interface TabPlaceholderProps {
  title: string;
  description: string;
  apiHint: string;
  icon: ReactNode;
}

export function TabPlaceholder({ title, description, apiHint, icon }: TabPlaceholderProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      </CardHeader>
      <CardBody>
        <EmptyState
          icon={icon}
          title={description}
          description={`Will call: ${apiHint}`}
        />
      </CardBody>
    </Card>
  );
}