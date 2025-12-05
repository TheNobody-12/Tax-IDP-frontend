import React, { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useNavigation } from '../context/navigation';
import { StatusBadge } from '../components/StatusBadge';

export const OtherDocsPage = () => {
  const { navigate } = useNavigation();
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null);
      try {
        // Use global API base from Vite env, fallback to localhost
        const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:8080';
        const res = await fetch(`${API_BASE}/api/documents`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const normalized = data.map((d: any) => {
          const id = d.doc_id ?? d.DocID ?? d.docId ?? d.id;
          const clientId = d.client_id ?? d.ClientID ?? d.clientId;
          const clientName = d.client_name ?? d.ClientName ?? d.clientName;
          const year = d.tax_year ?? d.TaxYear ?? d.taxYear;
          const category = d.category ?? d.Category ?? d.predictedType ?? d.PredictedType;
          const confidenceRaw = d.confidence ?? d.PredictedConf ?? 0;
          const confidence = typeof confidenceRaw === 'number' ? confidenceRaw : Number(confidenceRaw) || 0;
          const status = d.status ?? d.Status ?? 'unknown';
          const llmUsed = d.llm_used ?? d.LLMUsed ?? false;
          const isOther = /other/i.test(String(category || '')) || confidence < 0.6 || String(status).toLowerCase() !== 'valid';
          return { id, clientId, clientName, year, category, confidence, status, llmUsed, isOther };
        }).filter((d: any) => d.isOther);
        setDocs(normalized);
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="mb-6"><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Other documents & low-confidence</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Triage bucket for unclassified or low-confidence documents.</p></div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/70">
        <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200 text-xs dark:divide-slate-800">
          <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-900/70 dark:text-slate-400"><tr><th className="px-3 py-3 text-left">Document</th><th className="px-3 py-3 text-left">Client</th><th className="px-3 py-3 text-left">Year</th><th className="px-3 py-3 text-left">Category</th><th className="px-3 py-3 text-left">Confidence</th><th className="px-3 py-3 text-left">Status</th><th className="px-3 py-3 text-right" /></tr></thead>
          <tbody className="divide-y divide-slate-100 bg-white/80 dark:divide-slate-800 dark:bg-slate-950/60">
            {loading && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">Loading...</td></tr>}
            {error && <tr><td colSpan={7} className="px-3 py-6 text-center text-red-500">{error}</td></tr>}
            {!loading && !error && docs.map(d => (
              <tr key={d.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/60 transition-colors">
                <td className="px-3 py-2 align-middle text-sky-600 dark:text-sky-400 font-medium">{d.id}</td>
                <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{d.clientName || d.clientId}</td>
                <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{d.year}</td>
                <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{d.category}</td>
                <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{(d.confidence * 100).toFixed(1)}%</td>
                <td className="px-3 py-2 align-middle"><StatusBadge status={d.status} /></td>
                <td className="px-3 py-2 text-right"><button onClick={() => navigate('document-detail', { docId: d.id })} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-[11px] text-slate-50 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors">Review<ChevronRight className="h-3 w-3" /></button></td>
              </tr>
            ))}
            {!loading && !error && docs.length === 0 && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-500">No other/low-confidence documents.</td></tr>}
          </tbody></table></div>
      </div>
    </div>
  );
};
