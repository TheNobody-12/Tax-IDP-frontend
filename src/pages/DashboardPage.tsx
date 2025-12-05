import React, { useEffect, useState } from 'react';
import { DataCard } from '../components/DataCard';
import { StatusBadge } from '../components/StatusBadge';

const API_BASE = (globalThis as any).__API_BASE__ || ((import.meta as any).env?.VITE_API_BASE) || 'http://localhost:8080';

export const DashboardPage = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/dashboard`);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        setData(j);
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const totals = data || { totalClients: 0, totalDocuments: 0, needsReview: 0, otherDocuments: 0, recent: [] };

  return (
    <div className="space-y-6">
      <div className="mb-6 flex items-start justify-between gap-4"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Dashboard</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">High-level overview of your tax document pipeline.</p></div></div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DataCard label="Active clients" value={totals.totalClients} accent="green" />
        <DataCard label="Documents processed" value={totals.totalDocuments} accent="blue" />
        <DataCard label="Needs review" value={totals.needsReview} accent="yellow" />
        <DataCard label="Other documents" value={totals.otherDocuments} accent="red" />
      </div>
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white/70 p-4 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/60">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recent documents</h2>
        <p className="mb-3 mt-1 text-xs text-slate-500 dark:text-slate-400">Last few documents flowing through Bronze → Silver → Gold.</p>
        <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-xs dark:divide-slate-800">
            <thead className="bg-slate-50/80 dark:bg-slate-900/70"><tr><th className="px-3 py-2 text-left font-medium">Document</th><th className="px-3 py-2 text-left font-medium">Client</th><th className="px-3 py-2 text-left font-medium">Year</th><th className="px-3 py-2 text-left font-medium">Category</th><th className="px-3 py-2 text-left font-medium">Confidence</th><th className="px-3 py-2 text-right font-medium">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white/80 dark:divide-slate-800 dark:bg-slate-950/60">
              {loading && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">Loading...</td></tr>}
              {!loading && (totals.recent || []).map((doc: any) => (
                <tr key={doc.docId} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/60 transition-colors">
                  <td className="px-3 py-2 align-middle font-medium text-sky-600 dark:text-sky-400">{doc.docId}</td>
                  <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{doc.clientName || doc.clientId}</td>
                  <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{doc.taxYear ?? 'N/A'}</td>
                  <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{doc.category}</td>
                  <td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{(Number(doc.confidence || 0) * 100).toFixed(1)}%</td>
                  <td className="px-3 py-2 align-middle text-right"><StatusBadge status={doc.status} /></td>
                </tr>
              ))}
              {!loading && (!totals.recent || totals.recent.length === 0) && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">No documents.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
