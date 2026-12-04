import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center p-10 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-light">
        <Icon className="h-6 w-6 text-forest" />
      </span>
      <p className="font-semibold text-charcoal">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-charcoal-soft">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
