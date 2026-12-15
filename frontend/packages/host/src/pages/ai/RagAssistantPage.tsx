import { useEffect, useState } from 'react';
import { Bot, FileText, Send, Upload, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import { Banner } from '../../components/ui';

interface RagDoc {
  id: string;
  title: string;
  category: string;
  version: number;
  status: string;
}

interface Citation {
  documentId: string;
  title: string;
  category: string;
  version: number;
  score: number;
  excerpt: string;
}

export default function RagAssistantPage({ user }: { user: any }) {
  const [docs, setDocs] = useState<RagDoc[]>([]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [asking, setAsking] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('leave_policy');
  const [content, setContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [docError, setDocError] = useState('');
  const [docSuccess, setDocSuccess] = useState('');

  const canManageDocs = user?.role === 'super_admin' || user?.role === 'tenant_admin';

  const loadDocs = async () => {
    try {
      const data = await apiRequest('/rag/documents');
      setDocs(Array.isArray(data) ? data : []);
    } catch {
      // ignore if empty
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      const res = await apiRequest('/rag/query', {
        method: 'POST',
        body: JSON.stringify({ question }),
      });
      setAnswer(res.answer || '');
      setCitations(Array.isArray(res.citations) ? res.citations : []);
    } catch (err: any) {
      setAnswer(err?.message || 'Failed to query HR knowledge base.');
      setCitations([]);
    } finally {
      setAsking(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocError('');
    setDocSuccess('');
    if (!title.trim() || !content.trim()) {
      setDocError('Enter a document title and paste the policy text before uploading.');
      return;
    }
    setUploading(true);
    try {
      await apiRequest('/rag/documents', {
        method: 'POST',
        body: JSON.stringify({ title, category, content }),
      });
      setDocSuccess(`"${title.trim()}" was uploaded and indexed.`);
      setTitle('');
      setContent('');
      await loadDocs();
    } catch (err: any) {
      setDocError(err?.message || 'Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleReindex = async (id: string) => {
    setDocError('');
    setDocSuccess('');
    try {
      await apiRequest(`/rag/documents/${id}/reindex`, { method: 'POST' });
      setDocSuccess('Document re-indexed.');
      await loadDocs();
    } catch (err: any) {
      setDocError(err?.message || 'Re-index failed. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    setDocError('');
    setDocSuccess('');
    try {
      await apiRequest(`/rag/documents/${id}`, { method: 'DELETE' });
      setDocSuccess('Document deleted.');
      await loadDocs();
    } catch (err: any) {
      setDocError(err?.message || 'Delete failed. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-bold tracking-tight text-slate-900">AI HR Knowledge Assistant</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ask policy questions grounded in your authorized company knowledge base.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="hrms-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Bot size={18} className="text-primary" />
            <span>Ask HR Assistant</span>
          </div>
          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What is our annual leave policy?"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={asking}
              className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60"
            >
              <Send size={15} />
              {asking ? 'Thinking...' : 'Ask'}
            </button>
          </form>

          {answer && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <p className="text-sm text-slate-800 whitespace-pre-wrap">{answer}</p>
              {citations.length > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Sources
                  </div>
                  {citations.map((c) => (
                    <div key={`${c.documentId}-${c.version}`} className="text-xs text-slate-600 flex items-center justify-between">
                      <span className="font-medium text-primary">{c.title} (v{c.version})</span>
                      <span className="text-slate-400">Score: {c.score}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hrms-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <FileText size={18} className="text-primary" />
            <span>Knowledge Base Documents ({docs.length})</span>
          </div>

          {docError && <Banner kind="error">{docError}</Banner>}
          {docSuccess && <Banner kind="success">{docSuccess}</Banner>}

          {canManageDocs && (
            <form onSubmit={handleUpload} className="space-y-3 border-b border-slate-100 pb-4">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Document title"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-primary"
                />
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-primary bg-white"
                >
                  <option value="leave_policy">Leave Policy</option>
                  <option value="attendance_policy">Attendance Policy</option>
                  <option value="payroll_guideline">Payroll Guideline</option>
                  <option value="handbook">Employee Handbook</option>
                  <option value="onboarding">Onboarding</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste policy text to index..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={uploading}
                className="bg-primary text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <Upload size={14} />
                {uploading ? 'Indexing...' : 'Upload & Index'}
              </button>
            </form>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {docs.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs">
                <div>
                  <div className="font-semibold text-slate-800">{doc.title}</div>
                  <div className="text-slate-400">
                    {doc.category} · v{doc.version} · {doc.status}
                  </div>
                </div>
                {canManageDocs && (
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleReindex(doc.id)} title="Re-index" className="p-1.5 text-slate-500 hover:text-primary">
                      <RefreshCw size={14} />
                    </button>
                    <button onClick={() => handleDelete(doc.id)} title="Delete" className="p-1.5 text-slate-500 hover:text-rose-600">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {docs.length === 0 && (
              <p className="text-xs text-slate-400">No indexed documents yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

