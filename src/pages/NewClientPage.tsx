import React, { useState } from 'react';
import { Loader2, ChevronLeft } from 'lucide-react';
import { useNavigation } from '../context/navigation';

const API_BASE = (globalThis as any).__API_BASE__ || ((import.meta as any).env?.VITE_API_BASE) || 'http://localhost:8080';

export const NewClientPage = () => {
  const { navigate } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setIsSubmitting(true); setError(null);
    try {
      if (!clientName) { setError('Client name is required'); setIsSubmitting(false); return; }
      const res = await fetch(`${API_BASE}/api/clients`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientName, email, phone, addressLine1, addressLine2, city, province, postalCode, country })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
      const data = await res.json();
      setClientId(data.clientId || data.ClientID || null);
      navigate('clients');
    } catch (err: any) { setError(err.message || String(err)); }
    finally { setIsSubmitting(false); }
  };
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-2 mb-4"><button onClick={() => navigate('clients')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500"><ChevronLeft className="h-4 w-4" /></button><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Add New Client</h1></div>
      {error && <div className="text-xs text-red-600">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/70">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Full Name</label><input required value={clientName} onChange={e=>setClientName(e.target.value)} placeholder="e.g. Jane Doe" className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Email Address</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="jane@example.com" className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Phone Number</label><input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2 md:col-span-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Address Line 1</label><input value={addressLine1} onChange={e=>setAddressLine1(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2 md:col-span-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Address Line 2</label><input value={addressLine2} onChange={e=>setAddressLine2(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">City</label><input value={city} onChange={e=>setCity(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Province</label><input value={province} onChange={e=>setProvince(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Postal Code</label><input value={postalCode} onChange={e=>setPostalCode(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-2"><label className="text-xs font-medium text-slate-700 dark:text-slate-300">Country</label><input value={country} onChange={e=>setCountry(e.target.value)} className="w-full h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
        </div>
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3"><button type="button" onClick={() => navigate('clients')} className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-full dark:text-slate-300 dark:hover:bg-slate-800 transition-colors">Cancel</button><button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-6 py-2 text-xs font-medium text-white shadow-sm shadow-sky-500/40 hover:bg-sky-500 disabled:opacity-70 disabled:cursor-not-allowed transition-colors">{isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{isSubmitting ? 'Creating...' : 'Create Client'}</button></div>
      </form>
    </div>
  );
};
