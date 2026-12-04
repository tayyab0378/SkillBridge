import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

type AlertKind = 'success' | 'error' | 'info';

interface AlertProps {
  kind: AlertKind;
  children: string;
}

const styles: Record<AlertKind, string> = {
  success: 'bg-success/10 text-success border-success/20',
  error: 'bg-error/10 text-error border-error/20',
  info: 'bg-forest/10 text-forest border-forest/20',
};

const icons: Record<AlertKind, typeof Info> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export default function Alert({ kind, children }: AlertProps) {
  const Icon = icons[kind];
  return (
    <div className={`mb-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${styles[kind]}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span className="[overflow-wrap:anywhere]">{children}</span>
    </div>
  );
}
