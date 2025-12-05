import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Search, Copy } from 'lucide-react';

export const JsonViewer = ({ data, label = 'JSON (silver payload)' }: { data: any; label?: string }) => {
  const [expanded, setExpanded] = useState(true);
  const [filter, setFilter] = useState('');
  const jsonString = useMemo(() => JSON.stringify(data, null, 2), [data]);
  const filtered = useMemo(() => {
    if (!filter.trim()) return jsonString;
    return jsonString.split('\n').filter(l => l.toLowerCase().includes(filter.toLowerCase())).join('\n');
  }, [jsonString, filter]);
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-950/95 text-slate-100 shadow-inner dark:border-slate-800">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-3 py-2">
        <button onClick={() => setExpanded(e => !e)} className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-200">
          {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}{label}
        </button>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-slate-500" />
            <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter keys..." className="h-7 rounded-full bg-slate-900 pl-7 pr-2 text-xs text-slate-100 outline-none placeholder:text-slate-500" />
          </div>
          <button className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 flex items-center gap-1" onClick={() => navigator.clipboard.writeText(jsonString)}>
            <Copy className="h-3 w-3" />Copy
          </button>
        </div>
      </div>
      {expanded && <pre className="max-h-80 overflow-auto p-3 text-xs leading-relaxed font-mono">{filtered}</pre>}
    </div>
  );
};
