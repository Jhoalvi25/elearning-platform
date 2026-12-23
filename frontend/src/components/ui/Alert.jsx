import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const STYLES = {
  error: { box: 'bg-red-50 text-red-800 ring-red-200/70', icon: AlertCircle },
  success: { box: 'bg-green-50 text-green-800 ring-green-200/70', icon: CheckCircle2 },
  info: { box: 'bg-indigo-50 text-indigo-800 ring-indigo-200/70', icon: Info },
  warning: { box: 'bg-amber-50 text-amber-900 ring-amber-200/70', icon: AlertTriangle },
};

export default function Alert({ type = 'info', children, action }) {
  const { box, icon: Icon } = STYLES[type];
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl p-3 text-sm ring-1 ring-inset ${box}`}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1">{children}</div>
      {action}
    </div>
  );
}
