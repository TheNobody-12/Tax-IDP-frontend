import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigation } from '../context/navigation';
import { DataCard } from '../components/DataCard';
import { StatusBadge } from '../components/StatusBadge';

const API_BASE = (globalThis as any).__API_BASE__ || ((import.meta as any).env?.VITE_API_BASE) || 'http://localhost:8080';

export const ClientProfilePage = () => {
  const { params, navigate } = useNavigation();
  const clientId = params.clientId;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [client, setClient] = useState<any | null>(null);
  const [docs, setDocs] = useState<any[]>([]);

  useEffect(() => {
    if (!clientId) return;
    const load = async () => {
      setLoading(true); setError(null);
      try {
        const [cRes, dRes] = await Promise.all([
          fetch(`${API_BASE}/api/clients`),
          fetch(`${API_BASE}/api/documents?client_id=${encodeURIComponent(clientId)}`)
        ]);
        if (!cRes.ok) throw new Error('Clients HTTP ' + cRes.status);
        if (!dRes.ok) throw new Error('Docs HTTP ' + dRes.status);
        const clients = await cRes.json();
        const clientObj = (Array.isArray(clients) ? clients : []).find((c: any) => (c.clientId || c.ClientID) === clientId);
        setClient(clientObj || { clientId });
        const docMeta = await dRes.json();
        const normalized = (Array.isArray(docMeta) ? docMeta : []).map((m: any) => ({
          id: m.doc_id || m.docId || m.id,
          category: m.category || m.predictedType || '',
          confidence: typeof m.confidence === 'number' ? m.confidence : (m.predictedConf ?? 0),
          year: m.tax_year || m.taxYear || '',
          status: m.status || 'unknown',
          isOther: /other/i.test(m.category || m.predictedType || '') || (m.status && m.status !== 'valid')
        }));
        setDocs(normalized);
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, [clientId]);

  if (!clientId) return <div className="text-sm">Missing client id.</div>;
  if (loading) return <div className="text-sm">Loading...</div>;
  if (error) return <div className="text-sm text-red-500">{error}</div>;

  const byCategory = docs.reduce<Record<string, number>>((acc, d) => { acc[d.category] = (acc[d.category] ?? 0) + 1; return acc; }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4"><button onClick={() => navigate('clients')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500"><ChevronLeft className="h-4 w-4" /></button><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">{client?.name || clientId}</h1></div>
      <div className="grid gap-4 md:grid-cols-3"><DataCard label="Documents linked" value={docs.length} accent="blue" /><DataCard label="Needs review" value={docs.filter(d => d.status !== 'valid').length} accent="yellow" /><DataCard label="Other documents" value={docs.filter(d => d.isOther).length} accent="red" /></div>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Contact details</h2><dl className="mt-3 space-y-1 text-slate-600 dark:text-slate-300"><div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>ID</dt><dd className="font-mono">{client?.clientId || clientId}</dd></div><div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>Email</dt><dd className="font-medium">{client?.email}</dd></div><div className="flex justify-between py-1"><dt>Phone</dt><dd className="font-medium">{client?.phone}</dd></div><div className="flex justify-between py-1"><dt>Address</dt><dd className="font-medium">{client?.address}</dd></div></dl></div>
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Documents by category</h2><ul className="mt-3 space-y-2">{Object.entries(byCategory).map(([cat,count]) => (<li key={cat} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-slate-700 dark:bg-slate-950/70 dark:text-slate-300"><span className="truncate text-xs">{cat}</span><span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] text-slate-100 dark:bg-slate-700">{count}</span></li>))}{Object.keys(byCategory).length===0 && <li className="text-xs text-slate-500 dark:text-slate-400">No documents yet.</li>}</ul></div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Documents</h2><p className="mb-3 mt-1 text-xs text-slate-500 dark:text-slate-400">Drill into a specific slip to review extraction details.</p><div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800"><table className="min-w-full divide-y divide-slate-200 text-xs dark:divide-slate-800"><thead className="bg-slate-50/80 dark:bg-slate-900/70"><tr><th className="px-3 py-2 text-left font-medium">Document</th><th className="px-3 py-2 text-left font-medium">Year</th><th className="px-3 py-2 text-left font-medium">Category</th><th className="px-3 py-2 text-left font-medium">Confidence</th><th className="px-3 py-2 text-left font-medium">Status</th><th className="px-3 py-2 text-right font-medium" /></tr></thead><tbody className="divide-y divide-slate-100 bg-white/80 dark:divide-slate-800 dark:bg-slate-950/60">{docs.map(d => (<tr key={d.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/60"><td className="px-3 py-2 align-middle text-sky-600 dark:text-sky-400">{d.id}</td><td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{d.year || 'N/A'}</td><td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{d.category}</td><td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300">{(Number(d.confidence) * 100).toFixed(1)}%</td><td className="px-3 py-2 align-middle text-slate-700 dark:text-slate-300"><StatusBadge status={d.status} /></td><td className="px-3 py-2 text-right"><button onClick={() => navigate('document-detail', { docId: d.id })} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-[11px] text-slate-50 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600">Open<ChevronRight className="h-3 w-3" /></button></td></tr>))}{docs.length === 0 && (<tr><td colSpan={6} className="px-3 py-6 text-center text-slate-500">No documents.</td></tr>)}</tbody></table></div></section>
    </div>
  );
};
