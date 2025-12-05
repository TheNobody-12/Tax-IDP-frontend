import React, { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, CheckCircle2, RefreshCw } from 'lucide-react';
import { useNavigation } from '../context/navigation';
import { StatusBadge } from '../components/StatusBadge';
import { JsonViewer } from '../components/JsonViewer';
import { PDFViewer } from '../components/PDFViewer';

const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:8080';

interface MetaDoc {
  doc_id: string; client_id?: string; client_name?: string; tax_year?: number; category?: string; confidence?: number; status?: string;
}
interface SilverPage { page_number: number; status: string; category: string; confidence: number; extracted_fields: Record<string, any>; error?: string | null }
interface SilverDoc { doc_id: string; category?: string; tax_year?: number; pages: SilverPage[] }

export const ReviewPage = () => {
  const { params } = useNavigation();
  const [docs, setDocs] = useState<MetaDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState(params.docId || '');
  const [meta, setMeta] = useState<MetaDoc | null>(null);
  const [silver, setSilver] = useState<SilverDoc | null>(null);
  const [status, setStatus] = useState('needs_review');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageEdit, setPageEdit] = useState<SilverPage | null>(null);
  const [fieldDrafts, setFieldDrafts] = useState<Record<string, string>>({});
  const [catDraft, setCatDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [overallCategoryDraft, setOverallCategoryDraft] = useState<string>('');
  const CATEGORY_OPTIONS = [
    // Align with Gold schema naming
    'TSlips','Medical expenses','Charitable donations','Political donations','Child care expenses','RRSP contribution','Union and Professional Dues','Property Tax receipt','Rent receipt','Other documents'
  ];

  // Load document list
  useEffect(() => {
    const loadDocs = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/documents`);
        const data = await res.json();
        const normalized: MetaDoc[] = (data || []).map((d: any) => ({
          doc_id: d.doc_id ?? d.DocID ?? d.id,
          client_id: d.client_id ?? d.ClientID,
          client_name: d.client_name ?? d.ClientName,
          tax_year: d.tax_year ?? d.TaxYear,
          category: d.category ?? d.Category,
          confidence: typeof (d.confidence ?? d.PredictedConf) === 'number' ? (d.confidence ?? d.PredictedConf) : Number(d.confidence ?? d.PredictedConf) || 0,
          status: d.status ?? d.Status ?? 'unknown',
        }));
        setDocs(normalized);
        if (!selectedDocId && normalized.length > 0) setSelectedDocId(normalized[0].doc_id);
      } catch (e:any) { setError(e.message); }
    }; loadDocs();
  }, []);

  // Load selected doc meta+silver
  useEffect(() => {
    if (!selectedDocId) return;
    const loadDetail = async () => {
      setLoading(true); setError(null);
      try {
        const res = await fetch(`${API_BASE}/api/documents/${selectedDocId}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const m = data.document; const s = data.silver;
        // Normalize meta
        const metaNorm: MetaDoc = {
          doc_id: m.doc_id ?? m.DocID ?? selectedDocId,
          client_id: m.client_id ?? m.ClientID,
          client_name: m.client_name ?? m.ClientName,
          tax_year: m.tax_year ?? m.TaxYear,
          category: m.category ?? m.Category,
          confidence: typeof (m.confidence ?? m.PredictedConf) === 'number' ? (m.confidence ?? m.PredictedConf) : Number(m.confidence ?? m.PredictedConf) || 0,
          status: m.status ?? m.Status ?? 'needs_review',
        };
        // Normalize silver
        const pages = Array.isArray(s?.pages) ? s.pages.map((p: any) => ({
          page_number: p.page_number ?? p.pageNumber,
          status: p.status ?? 'unknown',
          category: p.category ?? '',
          confidence: typeof p.confidence === 'number' ? p.confidence : Number(p.confidence) || 0,
          extracted_fields: p.extracted_fields ?? p.extractedFields ?? {},
          error: p.error ?? null,
        })) : [];
        const silverNorm: SilverDoc = {
          doc_id: s?.doc_id ?? s?.DocID ?? metaNorm.doc_id,
          category: s?.category ?? s?.Category ?? metaNorm.category,
          tax_year: s?.tax_year ?? s?.TaxYear ?? metaNorm.tax_year,
          pages,
        };
        setMeta(metaNorm); setSilver(silverNorm);
        setStatus(metaNorm.status || 'needs_review');
      } catch (e:any) { setError(e.message); }
      finally { setLoading(false); }
    }; loadDetail();
  }, [selectedDocId]);

  // Helper to flatten nested objects for editing (dot notation)
  function flattenFields(obj: any, prefix = ''): Record<string,string> {
    const out: Record<string,string> = {};
    if (obj == null || typeof obj !== 'object') return out;
    for (const [k,v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        Object.assign(out, flattenFields(v, path));
      } else if (Array.isArray(v)) {
        v.forEach((item, i) => {
          const ipath = `${path}[${i}]`;
          if (item && typeof item === 'object') Object.assign(out, flattenFields(item, ipath));
          else out[ipath] = String(item);
        });
      } else {
        out[path] = String(v ?? '');
      }
    }
    return out;
  }
  // Helper to rebuild nested structure from dot notation
  function expandFlatFields(flat: Record<string,string>): any {
    const root: any = {};
    for (const [path,value] of Object.entries(flat)) {
      const parts = path.split('.');
      let cur = root;
      for (let i=0;i<parts.length;i++) {
        const part = parts[i];
        // array handling like key[0]
        const arrMatch = part.match(/^(.*)\[(\d+)\]$/);
        if (arrMatch) {
          const base = arrMatch[1]; const idx = parseInt(arrMatch[2],10);
          if (!(base in cur)) cur[base] = [];
          if (!Array.isArray(cur[base])) cur[base] = [];
          while (cur[base].length <= idx) cur[base].push(null);
          if (i === parts.length - 1) {
            // final value
            cur[base][idx] = coerceValue(value);
          } else {
            if (cur[base][idx] == null || typeof cur[base][idx] !== 'object') cur[base][idx] = {};
            cur = cur[base][idx];
          }
          continue;
        }
        if (i === parts.length - 1) {
          cur[part] = coerceValue(value);
        } else {
          if (!(part in cur) || typeof cur[part] !== 'object' || cur[part] == null) cur[part] = {};
          cur = cur[part];
        }
      }
    }
    return root;
  }
  function coerceValue(v: string): any {
    const num = Number(v);
    if (!isNaN(num) && v.trim() !== '') return num;
    const low = v.trim().toLowerCase();
    if (low === 'true') return true;
    if (low === 'false') return false;
    if (low === 'null' || low === '') return null;
    return v;
  }

  // When selecting a page to edit
  const selectPage = (p: SilverPage) => {
    setPageEdit(p);
    const flat = flattenFields(p.extracted_fields || {});
    setFieldDrafts(flat);
    setCatDraft(p.category || '');
    setSaved(false);
  };

  const handleFieldChange = (key: string, value: string) => setFieldDrafts(prev => ({ ...prev, [key]: value }));

  const savePage = async () => {
    if (!silver || !pageEdit) return;
    setLoading(true); setError(null);
    try {
      const reconstructed = expandFlatFields(fieldDrafts);
      const payload = {
        extracted_fields: reconstructed,
        category: catDraft,
      };
      const res = await fetch(`${API_BASE}/api/documents/${silver.doc_id}/silver/page/${pageEdit.page_number}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await res.json();
      // reload silver
      const r2 = await fetch(`${API_BASE}/api/documents/${silver.doc_id}`);
      const d2 = await r2.json();
      // Normalize reload
      const pages2 = Array.isArray(d2.silver?.pages) ? d2.silver.pages.map((p: any) => ({
        page_number: p.page_number ?? p.pageNumber,
        status: p.status ?? 'unknown',
        category: p.category ?? '',
        confidence: typeof p.confidence === 'number' ? p.confidence : Number(p.confidence) || 0,
        extracted_fields: p.extracted_fields ?? p.extractedFields ?? {},
        error: p.error ?? null,
      })) : [];
      setSilver({
        doc_id: d2.silver?.doc_id ?? d2.silver?.DocID ?? silver.doc_id,
        category: d2.silver?.category ?? d2.silver?.Category ?? silver.category,
        tax_year: d2.silver?.tax_year ?? d2.silver?.TaxYear ?? silver.tax_year,
        pages: pages2,
      });
      const updatedPage = pages2.find((p: SilverPage) => p.page_number === pageEdit.page_number);
      if (updatedPage) selectPage(updatedPage);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e:any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const saveMeta = async () => {
    if (!meta) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/documents/${meta.doc_id}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, category: meta.category })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const newMetaRaw = await res.json();
      const newMeta: MetaDoc = {
        doc_id: newMetaRaw.doc_id ?? newMetaRaw.DocID ?? meta.doc_id,
        client_id: newMetaRaw.client_id ?? newMetaRaw.ClientID ?? meta.client_id,
        client_name: newMetaRaw.client_name ?? newMetaRaw.ClientName ?? meta.client_name,
        tax_year: newMetaRaw.tax_year ?? newMetaRaw.TaxYear ?? meta.tax_year,
        category: newMetaRaw.category ?? newMetaRaw.Category ?? meta.category,
        confidence: typeof (newMetaRaw.confidence ?? newMetaRaw.PredictedConf) === 'number' ? (newMetaRaw.confidence ?? newMetaRaw.PredictedConf) : Number(newMetaRaw.confidence ?? newMetaRaw.PredictedConf) || (meta.confidence || 0),
        status: newMetaRaw.status ?? newMetaRaw.Status ?? status,
      };
      setMeta(newMeta);
      setSaved(true); setTimeout(() => setSaved(false), 2500);
    } catch (e:any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const saveOverallCategory = async () => {
    if (!meta) return;
    // only allow when current category is Other documents
    const isOther = (meta.category || '').toLowerCase() === 'other documents';
    if (!isOther) { setError('Override allowed only when current category is "Other documents"'); return; }
    if (!overallCategoryDraft) { setError('Select a category to apply'); return; }
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/documents/${meta.doc_id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: overallCategoryDraft })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d2 = await (await fetch(`${API_BASE}/api/documents/${meta.doc_id}`)).json();
      // Normalize reload
      const m2 = d2.document;
      const s2 = d2.silver;
      setMeta({
        doc_id: m2.doc_id ?? m2.DocID ?? meta.doc_id,
        client_id: m2.client_id ?? m2.ClientID ?? meta.client_id,
        client_name: m2.client_name ?? m2.ClientName ?? meta.client_name,
        tax_year: m2.tax_year ?? m2.TaxYear ?? meta.tax_year,
        category: m2.category ?? m2.Category ?? overallCategoryDraft,
        confidence: typeof (m2.confidence ?? m2.PredictedConf) === 'number' ? (m2.confidence ?? m2.PredictedConf) : Number(m2.confidence ?? m2.PredictedConf) || (meta.confidence || 0),
        status: m2.status ?? m2.Status ?? status,
      });
      const pages2 = Array.isArray(s2?.pages) ? s2.pages.map((p: any) => ({
        page_number: p.page_number ?? p.pageNumber,
        status: p.status ?? 'unknown',
        category: p.category ?? '',
        confidence: typeof p.confidence === 'number' ? p.confidence : Number(p.confidence) || 0,
        extracted_fields: p.extracted_fields ?? p.extractedFields ?? {},
        error: p.error ?? null,
      })) : [];
      setSilver({
        doc_id: s2?.doc_id ?? s2?.DocID ?? meta.doc_id,
        category: s2?.category ?? s2?.Category ?? overallCategoryDraft,
        tax_year: s2?.tax_year ?? s2?.TaxYear ?? meta.tax_year,
        pages: pages2,
      });
      setSaved(true); setTimeout(() => setSaved(false), 2500);
    } catch (e:any) { setError(e.message); }
    finally { setLoading(false); }
  };

  const downloadSilverJson = () => { if (!silver) return; const data = JSON.stringify(silver, null, 2); const blob = new Blob([data], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `silver-${selectedDocId}.json`; a.click(); };
  const downloadSilverCsv = () => { if (!silver) return; window.open(`${API_BASE}/api/documents/${silver.doc_id}/silver/csv`, '_blank'); };

  const clientDisplay = meta ? meta.client_name || meta.client_id : '';
  return (
    <div className="space-y-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">Human review & classification</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Edit page fields and finalize document status.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={downloadSilverJson} disabled={!silver} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"><Download className="h-3.5 w-3.5" />JSON</button>
          <button onClick={downloadSilverCsv} disabled={!silver} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"><FileSpreadsheet className="h-3.5 w-3.5" />CSV</button>
          <StatusBadge status={status} />
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-2 text-[11px] text-red-600 dark:bg-red-950/30 dark:text-red-400">{error}</div>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <div className="space-y-2">
            <label className="text-[11px] font-medium text-slate-700 dark:text-slate-200">Select document</label>
            <select value={selectedDocId} onChange={e => setSelectedDocId(e.target.value)} className="h-8 w-full rounded-xl border border-slate-300 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
              <option value="" disabled>Choose a document</option>
              {docs.map(d => (<option key={d.doc_id} value={d.doc_id}>{d.doc_id} • {d.category}</option>))}
            </select>
          </div>
          {meta && (
            <div className="mt-3 grid gap-3 rounded-2xl bg-slate-50 p-3 text-[11px] text-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
              <div className="flex justify-between"><span className="font-medium">Client</span><span>{clientDisplay}</span></div>
              <div className="flex justify-between"><span className="font-medium">Tax year</span><span>{meta.tax_year}</span></div>
              <div className="flex justify-between"><span className="font-medium">Model confidence</span><span>{((meta.confidence || 0) * 100).toFixed(1)}%</span></div>
            </div>
          )}
          {silver && (
            <div className="space-y-3">
              <div className="flex items-center justify-between"><h2 className="text-[11px] font-semibold">Pages</h2><button onClick={() => selectedDocId && setSelectedDocId(selectedDocId)} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-1 text-[10px] text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600"><RefreshCw className="h-3 w-3" />Reload</button></div>
              <div className="max-h-40 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
                {silver.pages.map(p => (
                  <button key={p.page_number} onClick={() => selectPage(p)} className={`flex w-full items-center justify-between px-3 py-1.5 text-[11px] text-left hover:bg-slate-50 dark:hover:bg-slate-800 ${pageEdit?.page_number===p.page_number ? 'bg-slate-100 dark:bg-slate-800/70 font-medium' : ''}`}>Page {p.page_number}<span className="ml-2 text-[10px] text-slate-500">{p.category} • {(p.confidence*100).toFixed(0)}%</span></button>
                ))}
              </div>
            </div>
          )}
          {pageEdit && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-[11px] dark:border-slate-700 dark:bg-slate-900">
              <div className="mb-2 flex items-center justify-between"><span className="font-semibold">Edit Page {pageEdit.page_number}</span></div>
              <div className="mb-2"><label className="block text-[10px] font-medium text-slate-500">Page Category</label><input value={catDraft} onChange={e => setCatDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100" /></div>
              <div className="max-h-48 space-y-2 overflow-auto pr-1">
                {Object.entries(fieldDrafts).map(([k,v]) => (
                  <div key={k} className="flex items-center gap-2 rounded-lg bg-slate-50 px-2 py-1.5 dark:bg-slate-950/70">
                    <div className="w-36 truncate font-mono text-[10px] text-slate-500">{k}</div>
                    <input value={v} onChange={e => handleFieldChange(k, e.target.value)} className="flex-1 rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
                  </div>
                ))}
                {Object.keys(fieldDrafts).length===0 && <div className="text-slate-500 dark:text-slate-400">No extracted fields.</div>}
              </div>
              <div className="mt-3 flex justify-end"><button onClick={savePage} className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[10px] font-medium text-white hover:bg-sky-500"><CheckCircle2 className="h-3 w-3" />Save Page</button></div>
            </div>
          )}
          <div className="mt-4 flex items-center justify-between"><div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400"><span className="text-slate-400">Mark document as</span><select value={status} onChange={e => setStatus(e.target.value)} className="h-7 rounded-full border border-slate-300 bg-slate-50 px-2 text-[11px] text-slate-800 outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"><option value="valid">Valid</option><option value="needs_review">Needs review</option><option value="low_confidence">Low confidence</option><option value="error">Error</option></select></div><button onClick={saveMeta} disabled={!meta} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-1.5 text-[11px] font-medium text-white shadow-sm shadow-sky-500/40 hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-400 transition-colors"><CheckCircle2 className="h-3.5 w-3.5" />Save Status</button></div>
          {saved && <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-[11px] text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5" />Changes saved.</div>}
          {meta && (meta.category || '').toLowerCase() === 'other documents' && (
            <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-[11px] dark:border-sky-900/40 dark:bg-sky-950/40">
              <div className="mb-2 font-medium text-slate-800 dark:text-slate-100">Set overall document category</div>
              <div className="flex items-center gap-2">
                <select value={overallCategoryDraft} onChange={e => setOverallCategoryDraft(e.target.value)} className="h-8 flex-1 rounded-xl border border-slate-300 bg-white px-2 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                  <option value="">Choose category</option>
                  {CATEGORY_OPTIONS.filter(c => c !== 'Other documents').map(c => (<option key={c} value={c}>{c}</option>))}
                </select>
                <button onClick={saveOverallCategory} className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-3 py-1.5 text-[10px] font-medium text-white hover:bg-sky-500"><CheckCircle2 className="h-3 w-3" />Apply</button>
              </div>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">This sets the overall category in meta and silver root only. Page categories remain unchanged.</p>
            </div>
          )}
        </section>
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Context</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Use the PDF preview and silver JSON to validate fields.</p>
          <div className="space-y-3">
            <div>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">PDF preview</h3>
              {selectedDocId ? <PDFViewer url={`${API_BASE}/api/documents/${selectedDocId}/pdf`} /> : <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-[11px] text-slate-400 dark:border-slate-700 dark:bg-slate-950/60">Select a document.</div>}
            </div>
            <div>
              <h3 className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Silver JSON (Source of Truth)</h3>
              {silver ? <JsonViewer data={silver} /> : <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">No silver payload.</div>}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
