
import React, { useState, useEffect } from 'react';
import { Settings, Pen, Plus, Trash2, Save, X, RefreshCw, Code, Layout } from 'lucide-react';

interface ProcessorConfig {
  id: number;
  name: string;
  displayName: string;
  description: string;
  systemPrompt: string;
  userPrompt: string;
  schemaDefinition: string;
  enabled: boolean;
  isSystem: boolean;
}

export function SettingsPage() {
  const [processors, setProcessors] = useState<ProcessorConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProcessor, setSelectedProcessor] = useState<ProcessorConfig | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ProcessorConfig>>({});
  const [schemaFields, setSchemaFields] = useState<any[]>([]);
  const [notification, setNotification] = useState<{type: 'success'|'error', message: string} | null>(null);

  const API_BASE =
    (globalThis as any).__API_BASE__ ||
    (import.meta as any).env?.VITE_API_BASE ||
    'http://localhost:8080';

  useEffect(() => {
    fetchProcessors();
  }, []);

  // Sync fields to JSON string whenever they change
  useEffect(() => {
    if (isEditing) {
      const schema = { fields: schemaFields };  
      setEditForm(prev => ({ ...prev, schemaDefinition: JSON.stringify(schema, null, 2) }));
    }
  }, [schemaFields, isEditing]);
  
  const parseSchemaToFields = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr || '{}');
      return Array.isArray(parsed.fields) ? parsed.fields : [];
    } catch {
      return [];
    }
  };

  const updateSchemaField = (idx: number, key: string, val: string) => {
    const newFields = [...schemaFields];
    newFields[idx] = { ...newFields[idx], [key]: val };
    setSchemaFields(newFields);
    // Sync immediate to form
    const schema = { fields: newFields };
    setEditForm(prev => ({ ...prev, schemaDefinition: JSON.stringify(schema) }));
  };

  const addSchemaField = () => {
    const newFields = [...schemaFields, { name: '', type: 'string', description: '' }];
    setSchemaFields(newFields);
    const schema = { fields: newFields };
    setEditForm(prev => ({ ...prev, schemaDefinition: JSON.stringify(schema) }));
  };

  const removeSchemaField = (idx: number) => {
    const newFields = schemaFields.filter((_, i) => i !== idx);
    setSchemaFields(newFields);
    const schema = { fields: newFields };
    setEditForm(prev => ({ ...prev, schemaDefinition: JSON.stringify(schema) }));
  };

  const fetchProcessors = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings/processors`);
      if (res.ok) {
        const data = await res.json();
        setProcessors(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showNotify = (type: 'success'|'error', msg: string) => {
    setNotification({ type, message: msg });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleEdit = (proc: ProcessorConfig) => {
    setSelectedProcessor(proc);
    setEditForm({ ...proc });
    setSchemaFields(parseSchemaToFields(proc.schemaDefinition));
    setIsEditing(true);
  };

  const handleCreate = () => {
    setSelectedProcessor(null);
    const defaultFields = [{ name: 'amount', type: 'float', description: 'Total amount' }];
    setSchemaFields(defaultFields);
    setEditForm({
      name: '',
      displayName: 'New Processor',
      description: '',
      systemPrompt: '',
      userPrompt: '',
      schemaDefinition: JSON.stringify({ fields: defaultFields }),
      enabled: true,
      isSystem: false
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      if (selectedProcessor) {
        // Update
        const res = await fetch(`${API_BASE}/api/settings/processors/${selectedProcessor.name}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editForm)
        });
        if (!res.ok) throw new Error('Update failed');
        showNotify('success', 'Processor updated');
      } else {
        // Create
        const res = await fetch(`${API_BASE}/api/settings/processors`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editForm)
        });
        if (res.status === 409) {
          showNotify('error', 'Processor name already exists');
          return;
        }
        if (!res.ok) throw new Error('Create failed');
        showNotify('success', 'Processor created');
      }
      setIsEditing(false);
      fetchProcessors();
    } catch (err) {
      showNotify('error', 'Operation failed');
    }
  };

  const handleDelete = async (name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/settings/processors/${name}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Delete failed');
      showNotify('success', 'Processor deleted');
      fetchProcessors();
      if (selectedProcessor?.name === name) setIsEditing(false);
    } catch (err) {
      showNotify('error', 'Delete failed');
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-50 flex items-center gap-3">
            <Settings className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage document processors, prompts, and schemas.</p>
        </div>
        <button 
          onClick={handleCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-500 transition"
        >
          <Plus className="w-4 h-4" />
          Create Processor
        </button>
      </div>

      {notification && (
        <div className={`p-4 rounded-lg ${
          notification.type === 'success'
            ? 'bg-green-50 text-green-700 border border-green-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60'
            : 'bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60'
        }`}>
          {notification.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: List */}
        <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden lg:col-span-1 min-h-[500px]">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 font-medium text-slate-700 dark:text-slate-300 flex justify-between items-center">
            <span>Processors</span>
            <button onClick={fetchProcessors} className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500">Loading...</div>
            ) : processors.length === 0 ? (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500">No processors found.</div>
            ) : (
              processors.map(proc => (
                <div 
                  key={proc.name}
                  onClick={() => handleEdit(proc)}
                  className={`p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60 transition border-l-4 ${
                    selectedProcessor?.name === proc.name ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-800 dark:text-slate-100">{proc.displayName || proc.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">{proc.name}</p>
                    </div>
                    {proc.isSystem && (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 text-[10px] rounded-full uppercase tracking-wider font-bold">
                        System
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Editor */}
        <div className="bg-white/80 dark:bg-slate-900/70 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 lg:col-span-2 flex flex-col min-h-[600px]">
          {isEditing ? (
            <>
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/80 dark:bg-slate-900/70">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
                    {editForm.name && processors.find(p => p.name === editForm.name)?.isSystem ? 
                      <Layout className="w-5 h-5 text-indigo-500 dark:text-indigo-400" /> : 
                      <Code className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                    }
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                      {selectedProcessor ? 'Edit Processor' : 'New Processor'}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Configure prompt logic and output schema</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {selectedProcessor && !selectedProcessor.isSystem && (
                    <button 
                      onClick={() => handleDelete(selectedProcessor.name)}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition"
                      title="Delete Processor"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSave}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 dark:hover:bg-indigo-500 transition flex items-center gap-2 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Display Name</label>
                    <input 
                      type="text" 
                      value={editForm.displayName || ''}
                      onChange={e => setEditForm({...editForm, displayName: e.target.value})}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 outline-none transition"
                      placeholder="e.g. Medical Expenses"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Internal Name (Unique)</label>
                    <input 
                      type="text" 
                      value={editForm.name || ''}
                      onChange={e => setEditForm({...editForm, name: e.target.value})}
                      disabled={!!selectedProcessor}
                      className={`w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 outline-none transition font-mono text-sm ${
                        selectedProcessor ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 cursor-not-allowed' : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400'
                      }`}
                      placeholder="e.g. medical_expense"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Description</label>
                    <input 
                      type="text" 
                      value={editForm.description || ''}
                      onChange={e => setEditForm({...editForm, description: e.target.value})}
                      className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 outline-none transition"
                      placeholder="Brief description of what this processor does..."
                    />
                  </div>
                </div>

                {/* Prompt Editor */}
                <div>
                  <h3 className="text-md font-bold text-slate-800 dark:text-slate-100 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Prompt Configuration</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        System Prompt
                        <span className="text-xs font-normal text-slate-400 dark:text-slate-500 ml-2">Defines the AI persona and strict rules</span>
                      </label>
                      <textarea 
                        value={editForm.systemPrompt || ''}
                        onChange={e => setEditForm({...editForm, systemPrompt: e.target.value})}
                        className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 outline-none transition font-mono text-sm h-48 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100"
                        placeholder="You are a specialized tax assistant..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        User Prompt Template
                        <span className="text-xs font-normal text-slate-400 dark:text-slate-500 ml-2">Available variables: {'{chunk_content}'}, {'{prior_context}'}</span>
                      </label>
                      <textarea 
                        value={editForm.userPrompt || ''}
                        onChange={e => setEditForm({...editForm, userPrompt: e.target.value})}
                        className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-400 outline-none transition font-mono text-sm h-64 bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100"
                        placeholder="Extract info from the following doc:\n\n{chunk_content}..."
                      />
                    </div>
                  </div>
                </div>

                {/* Schema Editor (Table) */}
                <div>
                  <h3 className="text-md font-bold text-slate-800 dark:text-slate-100 mb-4 border-b border-slate-100 dark:border-slate-800 pb-2 flex justify-between items-center">
                    <span>Output Schema</span>
                    <button 
                      onClick={addSchemaField}
                      className="text-xs flex items-center gap-1 px-3 py-1.5 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300 rounded-md hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition font-medium"
                    >
                      <Plus className="w-3 h-3" />
                      Add Field
                    </button>
                  </h3>
                  
                  <div className="bg-slate-50 dark:bg-slate-950/60 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="px-4 py-3 w-1/4">Field Name</th>
                          <th className="px-4 py-3 w-1/4">Type</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3 w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {schemaFields.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-slate-400 dark:text-slate-500 italic">
                              No fields defined. Add one to get started.
                            </td>
                          </tr>
                        ) : (
                          schemaFields.map((field, idx) => (
                            <tr key={idx} className="group hover:bg-white dark:hover:bg-slate-900/70 transition">
                              <td className="px-4 py-2">
                                <input 
                                  type="text" 
                                  value={field.name}
                                  onChange={e => updateSchemaField(idx, 'name', e.target.value)}
                                  className="w-full bg-transparent border-b border-transparent focus:border-indigo-400 outline-none py-1 px-1 transition text-slate-900 dark:text-slate-100"
                                  placeholder="field_name"
                                />
                              </td>
                              <td className="px-4 py-2">
                                <select 
                                  value={field.type}
                                  onChange={e => updateSchemaField(idx, 'type', e.target.value)}
                                  className="w-full bg-transparent border-b border-transparent focus:border-indigo-400 outline-none py-1 px-1 transition text-slate-600 dark:text-slate-300"
                                >
                                  <option value="string">String</option>
                                  <option value="float">Number (Float)</option>
                                  <option value="integer">Integer</option>
                                  <option value="boolean">Boolean</option>
                                  <option value="array">Array (List)</option>
                                </select>
                              </td>
                              <td className="px-4 py-2">
                                <input 
                                  type="text" 
                                  value={field.description}
                                  onChange={e => updateSchemaField(idx, 'description', e.target.value)}
                                  className="w-full bg-transparent border-b border-transparent focus:border-indigo-400 outline-none py-1 px-1 transition text-slate-500 dark:text-slate-400"
                                  placeholder="Description..."
                                />
                              </td>
                              <td className="px-4 py-2 text-right">
                                <button 
                                  onClick={() => removeSchemaField(idx)}
                                  className="text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 opacity-0 group-hover:opacity-100 transition"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-2 text-xs text-slate-400 dark:text-slate-500 px-1">
                    Fields define the structured data extracted by the AI.
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 p-8">
              <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 rounded-2xl flex items-center justify-center mb-4">
                <Settings className="w-8 h-8 text-slate-300 dark:text-slate-600" />
              </div>
              <p className="text-lg font-medium text-slate-600 dark:text-slate-300">Select a processor to edit</p>
              <p className="text-sm mt-1 text-slate-500 dark:text-slate-400">Or create a new one to get started</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
