import { Shield, Users, Layers, Terminal, ToggleLeft, ToggleRight, Mail, Plus, RefreshCw, Edit, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

export default function SystemTab(props: any) {
  const { logs, templates, editingTemplate, setEditingTemplate, templateSubject, setTemplateSubject, templateBody, setTemplateBody, handleSaveTemplate } : any = props;
  return (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Email Templates */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Mail className="text-slate-700" size={20} />
              System Email Templates
            </h3>
            
            {editingTemplate ? (
              <form onSubmit={handleSaveTemplate} className="bg-slate-50 p-5 rounded-[14px] border space-y-4">
                <h4 className="font-semibold text-slate-800">Edit Template: <span className="font-mono text-sm">{editingTemplate.name}</span></h4>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Subject Line</label>
                  <input 
                    type="text" 
                    className="hrms-input !py-2"
                    value={templateSubject}
                    onChange={(e) => setTemplateSubject(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Template Body</label>
                  <textarea 
                    className="w-full p-2 border rounded bg-white text-sm font-mono"
                    rows={6}
                    value={templateBody}
                    onChange={(e) => setTemplateBody(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 text-sm">
                  <button type="submit" className="bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 transition">Save Template</button>
                  <button type="button" onClick={() => setEditingTemplate(null)} className="border px-3 py-1.5 rounded hover:bg-slate-100 transition">Cancel</button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                {templates.map((t: any) => (
                  <div key={t.id} className="hrms-card p-4 rounded-[14px] flex items-start justify-between">
                    <div>
                      <div className="font-bold text-slate-900 capitalize">{(t.name || 'Template').replace(/_/g, ' ')}</div>
                      <div className="text-xs text-slate-500 mt-1 font-mono">Subject: {t.subject}</div>
                    </div>
                    <button 
                      onClick={() => {
                        setEditingTemplate(t);
                        setTemplateSubject(t.subject);
                        setTemplateBody(t.body);
                      }}
                      className="text-slate-600 hover:text-blue-600 p-1.5 hover:bg-slate-50 rounded transition"
                      title="Edit Template"
                    >
                      <Edit size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Logs */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Terminal className="text-slate-700" size={20} />
              Platform Audit Logs
            </h3>
            
            <div className="border rounded-[14px] bg-slate-950 p-4 font-mono text-xs text-slate-300 hrms-card-shadow max-h-[380px] overflow-y-auto space-y-2.5">
              {logs.map((log: any) => (
                <div key={log.id} className="border-b border-slate-800 pb-2 flex flex-col gap-1">
                  <div className="flex justify-between text-slate-500">
                    <span className="text-blue-400 font-bold">[{log.action}]</span>
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                  <div className="text-slate-300 font-medium">{log.details}</div>
                </div>
              ))}
              {logs.length === 0 && <p className="text-slate-600 italic">No audit logs logged.</p>}
            </div>
          </div>
        </div>
  );
}
