import React, { useEffect, useState } from 'react';
import { ChevronLeft, FileText, Download, Trash2 } from 'lucide-react';
import { useNavigation } from '../context/navigation';
import { StatusBadge } from '../components/StatusBadge';
import { JsonViewer } from '../components/JsonViewer';
import { PageWiseExtractionTable } from '../components/PageWiseExtractionTable';
import { PDFViewer } from '../components/PDFViewer';

// Backend base URL (configure VITE_API_BASE). Fallback to http://localhost:8080
const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:8080';

export const DocumentDetailPage = () => {
  const { params, navigate } = useNavigation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docData, setDocData] = useState<any | null>(null);
  const [silver, setSilver] = useState<any | null>(null);

  useEffect(() => {
    const docId = params.docId;
    if (!docId) return;
    const fetchDetail = async () => {
      setLoading(true); setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/documents/${docId}`);
        if (!res.ok) {
          // Attempt to read text for better error
            const text = await res.text();
            throw new Error(`HTTP ${res.status} ${text.slice(0,120)}`);
        }
        const ctype = res.headers.get('content-type') || '';
        if (!ctype.includes('application/json')) {
          const text = await res.text();
          throw new Error(`Non-JSON response: ${text.slice(0,120)}`);
        }
        const data = await res.json();
        const meta = data.document || data; // handle legacy shape
        setDocData({
          id: meta.doc_id || meta.docId || meta.id,
          clientId: meta.client_id || meta.clientId,
          clientName: meta.client_name || meta.clientName,
          year: meta.tax_year || meta.taxYear,
          category: meta.category || meta.predictedType,
          confidence: meta.confidence || meta.predictedConf || 0,
          status: meta.status || 'unknown',
          classificationConfidence: meta.classification_confidence || 0,
          validationErrors: meta.validation_errors || [],
          validationWarnings: meta.validation_warnings || [],
        });
        setSilver(data.silver || null);
      } catch (e: any) { setError(e.message); }
      finally { setLoading(false); }
    };
    fetchDetail();
  }, [params.docId]);

  const downloadPageWiseCsv = () => {
    if (!docData) return;
    const a = document.createElement('a');
    a.href = `${API_BASE}/api/documents/${docData.id}/silver/csv`;
    a.download = `silver-${docData.id}.csv`;
    a.click();
  };

  const deleteDocument = async () => {
    if (!docData || !confirm('Are you sure you want to delete this document? This cannot be undone.')) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/documents/${docData.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      navigate('documents');
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  };

  const doc = docData; // maintain original variable naming for JSX below
  const clientDisplay = doc?.clientName || doc?.clientId;

  if (loading) return <div className="text-sm">Loading...</div>;
  if (error) return <div className="text-sm text-red-500">{error}</div>;
  if (!doc) return <div className="text-sm">Document not found.</div>;
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('documents')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500"><ChevronLeft className="h-4 w-4" /></button>
          <div><h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">{doc.id}</h1><p className="text-sm text-slate-500 dark:text-slate-400">{doc.category} • {doc.year} • {clientDisplay}</p></div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={doc.status} />
          <button onClick={deleteDocument} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-full transition-colors" title="Delete document">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className="space-y-3"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2"><FileText className="h-4 w-4 text-slate-500" /> Source PDF</h2><PDFViewer url={`${API_BASE}/api/documents/${doc.id}/pdf`} /><p className="text-[11px] text-slate-500 dark:text-slate-400">In production this viewer will stream the scanned slip directly from Bronze storage.</p></section>
          <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">Silver JSON<span className="text-[10px] font-normal text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">LLM extraction</span></h2></div>{silver ? (<><JsonViewer data={silver} /><PageWiseExtractionTable silver={silver} /></>) : (<div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">Silver payload not available.</div>)}</section>
        </div>
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex justify-between items-start mb-3"><h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Document summary</h2><button onClick={downloadPageWiseCsv} className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[10px] font-medium text-white shadow-sm shadow-sky-500/40 hover:bg-sky-500 transition-colors"><Download className="h-3 w-3" />Download Page-wise CSV</button></div>
            <dl className="space-y-2 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>Client</dt><dd className="font-medium">{clientDisplay}</dd></div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>Tax year</dt><dd className="font-medium">{doc.year}</dd></div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>Category</dt><dd className="font-medium">{doc.category}</dd></div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"><dt>Classification confidence</dt><dd className="font-medium">{(doc.classificationConfidence * 100).toFixed(1)}%</dd></div>
              <div className="flex justify-between py-1"><dt>Extraction confidence (Avg)</dt><dd className="font-medium">{(doc.confidence * 100).toFixed(1)}%</dd></div>
            </dl>
            {(doc.validationErrors.length > 0 || doc.validationWarnings.length > 0) && (
              <div className="mt-4 space-y-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Validation Details</h3>
                {doc.validationErrors.map((err: string, i: number) => (
                  <div key={i} className="rounded-lg bg-red-50 p-2 text-red-700 dark:bg-red-950/30 dark:text-red-300 border border-red-100 dark:border-red-900/50">
                    {err}
                  </div>
                ))}
                {doc.validationWarnings.map((warn: string, i: number) => (
                  <div key={i} className="rounded-lg bg-amber-50 p-2 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-100 dark:border-amber-900/50">
                    {warn}
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Gold records (SQL facts)</h2>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Gold summaries come from the backend when available.</p>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">No gold records are shown here.</p>
          </section>
        </div>
      </div>
    </div>
  );
};
