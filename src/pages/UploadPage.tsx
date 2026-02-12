import React, { useState, useEffect, useMemo } from 'react';
import { FileText, CheckCircle2, Loader2, Clock } from 'lucide-react';
import { useNavigation } from '../context/navigation';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:8080';

type UploadItem = {
  id: string;
  file?: File;
  displayName: string;
  status: 'ready' | 'uploading' | 'queued' | 'running' | 'completed' | 'failed';
  message?: string;
  jobId?: string;
  docId?: string;
  pagesDone?: number;
  pagesTotal?: number;
};

export const UploadPage = () => {
  const { setNavGuard } = useNavigation();
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [queue, setQueue] = useState<UploadItem[]>([]);
  const [ taxYear, setTaxYear ] = useState(2024);
  const [ selectedLlm, setSelectedLlm ] = useState('azure');
  const [ isClearing, setIsClearing ] = useState(false);
  const [ clients, setClients ] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/clients`);
        if (res.ok) {
          const data = await res.json();
          const normalized = (data || []).map((c: any) => ({
            clientId: c.client_id ?? c.ClientID ?? c.clientId,
            name: c.client_name ?? c.ClientName ?? c.name,
          }));
          setClients(normalized);
          if (!selectedClientId && normalized.length) setSelectedClientId(normalized[0].clientId);
        }
      } catch {}
    };
    load();
  }, []);

  const addToQueue = (files: FileList | null) => {
    if (!files) return;
    const items: UploadItem[] = Array.from(files).map(f => ({
      id: crypto.randomUUID(),
      file: f,
      displayName: f.name,
      status: 'ready',
    }));
    setQueue(prev => [...prev, ...items]);
  };

  const startUploads = async () => {
    const clientId = selectedClientId || undefined;
    const year = taxYear;
    const llm = selectedLlm;
    const toUpload = queue.filter(q => q.status === 'ready');
    for (const item of toUpload) {
      setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'uploading', message: 'Uploading' } : q));
      try {
        const form = new FormData();
        if (item.file) {
          form.append('file', item.file);
        }
        if (clientId) form.append('client_id', clientId);
        form.append('tax_year', String(year));
        form.append('llm_provider', llm);
        const res = await fetch(`${API_BASE}/api/documents`, { method: 'POST', body: form });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const jobId = data.job_id || data.jobId;
        setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'queued', jobId, message: 'Queued' } : q));
        if (jobId) pollJob(item.id, jobId);
      } catch (e: any) {
        setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'failed', message: e.message } : q));
      }
    }
  };

  const pollJob = (localId: string, jobId: string) => {
    let errorCount = 0;
    const poll = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/uploads/${jobId}`);
        if (!res.ok) {
           // If 404, truly failed/gone. If 5xx, maybe transient.
           if (res.status === 404) throw new Error('Job not found');
           throw new Error(`HTTP ${res.status}`);
        }
        const job = await res.json();
        errorCount = 0; // Reset on success

        const status = mapStatus(job.status);
        setQueue(prev => prev.map(q => q.id === localId ? {
          ...q,
          status,
          message: job.message,
          docId: job.doc_id ?? job.docId ?? q.docId,
          pagesDone: job.pages_done ?? job.pagesDone ?? q.pagesDone,
          pagesTotal: job.pages_total ?? job.pagesTotal ?? q.pagesTotal,
        } : q));
        if (status === 'completed' || status === 'failed') return;
      } catch (e: any) {
        console.warn('Poll error:', e);
        errorCount++;
        if (errorCount > 10) { // Fail after ~20s of continuous errors
             setQueue(prev => prev.map(q => q.id === localId ? { ...q, status: 'failed', message: e.message || 'Connection lost' } : q));
             return;
        }
        // Continue polling despite transient error
      }
      setTimeout(poll, 2000);
    };
    poll();
  };

  const mapStatus = (s: string): UploadItem['status'] => {
    if (s === 'running') return 'running';
    if (s === 'queued') return 'queued';
    if (s === 'completed') return 'completed';
    if (s === 'failed') return 'failed';
    return 'running';
  };

  const hasActive = useMemo(() => queue.some(q => ['uploading','queued','running'].includes(q.status)), [queue]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasActive) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasActive]);

  useEffect(() => {
    setNavGuard(hasActive ? { active: true, message: 'Uploads in progress. Please wait until they finish before navigating.' } : { active: false });
  }, [hasActive, setNavGuard]);

  // Initial load of existing jobs so guard applies even after refresh
  useEffect(() => {
    const loadExistingJobs = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/uploads`);
        if (!res.ok) return;
        const jobs = await res.json();
        const items: UploadItem[] = (jobs || []).map((j: any) => ({
          id: j.job_id || j.id || crypto.randomUUID(),
          displayName: j.filename || j.doc_id || j.docId || 'Job',
          status: mapStatus(j.status),
          message: j.message,
          jobId: j.job_id || j.id,
          docId: j.doc_id || j.docId,
          pagesDone: j.pages_done ?? j.pagesDone,
          pagesTotal: j.pages_total ?? j.pagesTotal,
        }));
        setQueue(prev => {
          const byJob = new Map((prev || []).map(p => [p.jobId || p.id, p]));
          items.forEach(it => {
            const key = it.jobId || it.id;
            if (!byJob.has(key)) byJob.set(key, it);
          });
          return Array.from(byJob.values());
        });
        items.forEach(it => {
          if (['queued','running','uploading'].includes(it.status) && it.jobId) {
            pollJob(it.id, it.jobId);
          }
        });
      } catch {}
    };
    loadExistingJobs();
  }, [API_BASE]);

  const clearJobs = async () => {
    setIsClearing(true);
    try {
      // Try DELETE first
      let res = await fetch(`${API_BASE}/api/uploads`, { method: 'DELETE' });
      
      // If DELETE is 405 (or not implemented), try POST fallback
      if (res.status === 405) {
        res = await fetch(`${API_BASE}/api/uploads/clear`, { method: 'POST' });
      }

      if (res.ok) {
        setQueue(prev => prev.filter(q => ['ready', 'uploading', 'queued', 'running'].includes(q.status)));
      } else {
        console.error('Failed to clear jobs backend-side:', res.status, await res.text());
        // Still clear frontend for better UX if it seems stuck
        setQueue(prev => prev.filter(q => ['ready', 'uploading', 'queued', 'running'].includes(q.status)));
      }
    } catch (err) {
      console.error('Error clearing jobs:', err);
      // Fallback: clear frontend anyway
      setQueue(prev => prev.filter(q => ['ready', 'uploading', 'queued', 'running'].includes(q.status)));
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-6"><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Upload documents</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Attach new slips and receipts to an existing client or create a new one.</p></div>
      <form onSubmit={e => { e.preventDefault(); startUploads(); }} className="space-y-4 rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/70">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1 text-xs"><label className="font-medium text-slate-700 dark:text-slate-200">Client</label><select value={selectedClientId} onChange={e => setSelectedClientId(e.target.value)} className="h-9 w-full rounded-xl border border-slate-300 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">{clients.map(c => (<option key={c.clientId} value={c.clientId}>{c.name || c.clientId}</option>))}<option value="new">Select Client</option></select></div>
          <div className="space-y-1 text-xs"><label className="font-medium text-slate-700 dark:text-slate-200">Tax year</label><input type="number" value={taxYear} onChange={e => setTaxYear(Number(e.target.value))} className="h-9 w-full rounded-xl border border-slate-300 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
          <div className="space-y-1 text-xs">
            <label className="font-medium text-slate-700 dark:text-slate-200">LLM Provider</label>
            <select 
              value={selectedLlm} 
              onChange={e => setSelectedLlm(e.target.value)} 
              className="h-9 w-full rounded-xl border border-slate-300 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="azure">Default (OpenAI)</option>
              <option value="anthropic">Anthropic Claude</option>
            </select>
          </div>
        </div>
        <div className="space-y-2 text-xs">
          <label className="font-medium text-slate-700 dark:text-slate-200">PDF documents</label>
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-full shadow-sm"><FileText className="h-6 w-6 text-sky-500" /></div>
            <p className="text-xs">Drag & drop PDFs here, or browse from your computer.</p>
            <p className="mt-1 text-[11px] text-slate-400">T4, T5, RRSP, donations, medical receipts, rent, FHSA, union dues, etc.</p>
            <input multiple type="file" accept="application/pdf" onChange={e => addToQueue(e.target.files)} className="mt-1 text-[11px] file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 dark:file:bg-sky-900 dark:file:text-sky-300" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400"><div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">i</div><span>Queued uploads run sequentially; you can add more while others process.</span></div>
          <div className="flex items-center gap-3">
            {queue.some(q => ['completed', 'failed'].includes(q.status)) && (
              <button 
                type="button" 
                onClick={clearJobs} 
                disabled={isClearing}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors disabled:opacity-50"
              >
                {isClearing ? 'Clearing...' : 'Clear finished'}
              </button>
            )}
            <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2 text-xs font-medium text-white shadow-sm shadow-sky-500/40 hover:bg-sky-500 transition-colors"><Clock className="h-3.5 w-3.5" />Start uploads</button>
          </div>
        </div>
        {queue.length > 0 && (
          <div className="space-y-2">
            {queue.map(item => (
              <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white/70 px-3 py-2 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-800 dark:text-slate-100">{item.displayName}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">{item.jobId ? `Job: ${item.jobId}` : 'Ready to upload'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    {(() => {
                      if (item.status === 'completed') return <div className="h-2 bg-emerald-500 transition-all w-full" />;
                      if (item.status === 'failed') return <div className="h-2 bg-red-500 transition-all w-full" />;
                      const pct = item.pagesTotal ? Math.min(100, Math.max(5, Math.round(((item.pagesDone ?? 0) / item.pagesTotal) * 100))) : undefined;
                      const width = pct ? `${pct}%` : (item.status === 'queued' ? '25%' : item.status === 'running' ? '60%' : '15%');
                      const color = 'bg-sky-500';
                      return <div className={`h-2 ${color} transition-all`} style={{ width }} />;
                    })()}
                  </div>
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 capitalize">
                    {item.status}{item.pagesTotal ? ` (${item.pagesDone ?? 0}/${item.pagesTotal})` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};
