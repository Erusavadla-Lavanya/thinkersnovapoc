import { useEffect, useState } from 'react';
import { Cpu, Play, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../utils/api';

interface AidlcWorkflow {
  id: string;
  title: string;
  status: string;
  steps: Array<{ agent: string; status: string; output?: string }>;
  approvedBy?: string;
}

export default function AidlcDashboardPage() {
  const [agents, setAgents] = useState<Array<{ role: string; description: string }>>([]);
  const [workflows, setWorkflows] = useState<AidlcWorkflow[]>([]);
  const [title, setTitle] = useState('');
  const [requirement, setRequirement] = useState('');
  const [running, setRunning] = useState(false);

  const loadData = async () => {
    try {
      const [a, w] = await Promise.all([
        apiRequest('/aidlc/agents'),
        apiRequest('/aidlc/workflows'),
      ]);
      setAgents(Array.isArray(a) ? a : []);
      setWorkflows(Array.isArray(w) ? w : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !requirement.trim()) return;
    setRunning(true);
    try {
      await apiRequest('/aidlc/workflows', {
        method: 'POST',
        body: JSON.stringify({ title, requirement }),
      });
      setTitle('');
      setRequirement('');
      await loadData();
    } finally {
      setRunning(false);
    }
  };

  const handleApprove = async (id: string) => {
    await apiRequest(`/aidlc/workflows/${id}/approve`, { method: 'POST' });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[20px] font-bold tracking-tight text-slate-900">AIDLC Development Agents</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Developer-only orchestration pipeline with human approval gates.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {agents.map((a) => (
          <div key={a.role} className="hrms-card p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
              <Cpu size={14} />
              <span>{a.role}</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">{a.description}</p>
          </div>
        ))}
      </div>

      <div className="hrms-card p-5 space-y-4">
        <div className="text-sm font-semibold text-slate-800">Start AIDLC Workflow</div>
        <form onSubmit={handleRun} className="space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Feature / Change title"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-primary"
          />
          <textarea
            rows={3}
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
            placeholder="Describe the requirement for the AIDLC agents..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={running}
            className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5"
          >
            <Play size={15} />
            {running ? 'Running 10 Agents...' : 'Run AIDLC Pipeline'}
          </button>
        </form>
      </div>

      <div className="space-y-3">
        {workflows.map((wf) => (
          <div key={wf.id} className="hrms-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm text-slate-900">{wf.title}</div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
                  {wf.status}
                </span>
                {wf.status === 'awaiting_approval' && (
                  <button
                    onClick={() => handleApprove(wf.id)}
                    className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 size={13} />
                    Approve
                  </button>
                )}
              </div>
            </div>
            <div className="text-xs text-slate-500">
              Completed {wf.steps.filter((s) => s.status === 'completed').length} / {wf.steps.length} agents
              {wf.approvedBy ? ` · Approved by ${wf.approvedBy}` : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

