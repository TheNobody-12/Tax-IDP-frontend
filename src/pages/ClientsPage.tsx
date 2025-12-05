import React, { useEffect, useState } from 'react';
import { Plus, ChevronRight } from 'lucide-react';
import { useNavigation } from '../context/navigation';

const PageHeader = ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) => (
  <div className="mb-6 flex items-start justify-between gap-4"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">{title}</h1>{subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}</div>{actions && <div className="flex items-center gap-2">{actions}</div>}</div>
);

// Use global API base set in main.tsx
const API_BASE = (globalThis as any).__API_BASE__ || ((import.meta as any).env?.VITE_API_BASE) || 'http://localhost:8080';

export const ClientsPage = () => {
  const { navigate } = useNavigation();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true); setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/clients`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        const normalized = list.map((c: any) => ({
          clientId: c.clientId || c.ClientID || c.id,
          name: c.name || c.clientName || c.ClientName || c.DisplayName || c.client_id || '',
          email: c.email || c.Email || '',
          phone: c.phone || c.Phone || '',
          sin: c.sin || c.SIN || '',
          address: c.address || [c.AddressLine1, c.AddressLine2, c.City, c.Province, c.PostalCode, c.Country].filter(Boolean).join(', '),
        }));
        setClients(normalized);
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Clients" subtitle="All client profiles with linked tax documents." actions={<button onClick={() => navigate('new-client')} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-xs font-medium text-white shadow-sm shadow-sky-500/40 hover:bg-sky-500 transition-colors"><Plus className="h-4 w-4" />New Client</button>} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/70">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
            <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/80 dark:text-slate-400"><tr><th className="px-4 py-3 text-left">Name</th><th className="px-4 py-3 text-left">Email</th><th className="px-4 py-3 text-left">Phone</th><th className="px-4 py-3 text-left">Address</th><th className="px-4 py-3" /></tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white/80 text-xs dark:divide-slate-800 dark:bg-slate-950/60">
              {loading && (<tr><td colSpan={5} className="px-4 py-6 text-center text-slate-500">Loading...</td></tr>)}
              {error && (<tr><td colSpan={5} className="px-4 py-6 text-center text-red-500">{error}</td></tr>)}
              {!loading && !error && clients.map(c => (
                <tr key={c.clientId || c.name} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/60 transition-colors group">
                  <td className="px-4 py-3 align-middle text-slate-800 dark:text-slate-100 font-medium">{c.name || c.clientId}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-300">{c.email}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-300">{c.phone}</td>
                  <td className="px-4 py-3 align-middle text-slate-700 dark:text-slate-300">{c.address}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => navigate('client-profile', { clientId: c.clientId })} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 shadow-sm hover:bg-sky-500 hover:text-white dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-sky-500 dark:hover:text-white transition-colors">View<ChevronRight className="h-3 w-3" /></button>
                  </td>
                </tr>
              ))}
              {!loading && !error && clients.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">No clients found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
