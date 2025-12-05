import React from 'react';
import { FileText, Sparkles } from 'lucide-react';

type Page = {
  page_number?: number;
  pageNumber?: number;
  category?: string;
  confidence?: number;
  llm_used?: boolean;
  status?: string;
  extracted_fields?: Record<string, any>;
};

function flattenFields(obj: Record<string, any>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  if (!obj || typeof obj !== 'object') return out;

  Object.entries(obj).forEach(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) {
      v.forEach((item, i) => {
        const arrKey = `${key}[${i}]`;
        if (item && typeof item === 'object') {
          Object.assign(out, flattenFields(item, arrKey));
        } else {
          out[arrKey] = item == null ? '' : String(item);
        }
      });
    } else if (v && typeof v === 'object') {
      Object.assign(out, flattenFields(v as any, key));
    } else {
      out[key] = v == null ? '' : String(v);
    }
  });

  return out;
}

export const PageWiseExtractionTable = ({ silver }: { silver: any }) => {
  if (!silver) return <p className="text-xs text-slate-500 dark:text-slate-400">No silver data available.</p>;
  const pages = Array.isArray(silver) ? silver : (silver.pages || []);
  if (pages.length === 0) return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <p className="text-xs text-slate-500 dark:text-slate-400">No page-wise breakdown found in Silver JSON.</p>
    </div>
  );
  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <FileText className="h-4 w-4 text-sky-500" /> Page-wise Extracted Fields
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Sparkles className="h-3 w-3" /> {pages.length} page{pages.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="space-y-3">
        {pages.map((page: any, idx: number) => (
          <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">
              <p className="font-medium text-xs text-slate-700 dark:text-slate-300">Page {page.page_number}</p>
              {page.confidence != null && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${page.confidence > 0.8 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                  {(page.confidence * 100).toFixed(1)}% Conf
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-[11px]">
              {Object.entries(flattenFields(page.extracted_fields ?? {})).map(([key, value]) => (
                <div key={key} className="flex justify-between items-center border-b border-slate-100 pb-1 dark:border-slate-800/50 last:border-0">
                  <span className="font-mono text-[10px] text-slate-500 truncate mr-2" title={key}>{key}</span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[60%] text-right" title={String(value)}>{String(value ?? '')}</span>
                </div>
              ))}
              {Object.keys(page.extracted_fields ?? {}).length === 0 && <p className="text-[10px] text-slate-400 italic col-span-2">No fields extracted on this page.</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
