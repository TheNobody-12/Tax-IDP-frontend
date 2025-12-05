import React from 'react';

const accentMap: Record<string, string> = {
  blue: 'border-sky-500/30 bg-sky-500/5',
  green: 'border-emerald-500/30 bg-emerald-500/5',
  yellow: 'border-amber-500/30 bg-amber-500/5',
  red: 'border-rose-500/30 bg-rose-500/5',
};

export const DataCard = ({ label, value, accent = 'blue' }: { label: string; value: React.ReactNode; accent?: string }) => (
  <div className={`rounded-2xl border p-4 shadow-sm backdrop-blur-sm dark:border-slate-800/80 ${accentMap[accent]}`}> 
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
    <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">{value}</p>
  </div>
);
