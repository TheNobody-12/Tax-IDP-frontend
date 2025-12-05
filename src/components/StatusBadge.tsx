import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

const statusConfig: Record<string, { label: string; className: string; Icon: any }> = {
  valid: { label: 'Valid', className: 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/40', Icon: CheckCircle2 },
  needs_review: { label: 'Needs review', className: 'bg-amber-500/10 text-amber-400 ring-1 ring-amber-500/40', Icon: AlertTriangle },
  low_confidence: { label: 'Low confidence', className: 'bg-red-500/10 text-red-400 ring-1 ring-red-500/40', Icon: AlertTriangle },
  error: { label: 'Error', className: 'bg-red-500/10 text-red-400 ring-1 ring-red-500/40', Icon: XCircle },
};

export const StatusBadge = ({ status }: { status: string }) => {
  const cfg = statusConfig[status] || statusConfig.error;
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.className}`}>
      <Icon className="h-3.5 w-3.5" />
      {cfg.label}
    </span>
  );
};
