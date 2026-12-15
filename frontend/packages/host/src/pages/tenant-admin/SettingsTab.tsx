import { 
  Building, Users, Layers, Sliders, BarChart2, Plus, 
  Trash2, Edit, Save, X, ToggleLeft, ToggleRight, 
  RefreshCw, CheckCircle, AlertTriangle, Play, Square, Calendar, FileText, Check
} from 'lucide-react';

// Must match the colours saved by handleSaveTheme() in hooks/useCompanyAdmin.ts.
const THEME_SWATCHES = [
  { id: 'blue', label: 'Blue', primary: '#3b82f6', secondary: '#1e3a8a' },
  { id: 'emerald', label: 'Emerald', primary: '#10b981', secondary: '#065f46' },
  { id: 'indigo', label: 'Indigo', primary: '#6366f1', secondary: '#3730a3' },
  { id: 'purple', label: 'Purple', primary: '#a855f7', secondary: '#581c87' },
  { id: 'rose', label: 'Rose', primary: '#f43f5e', secondary: '#9f1239' },
];

export default function SettingsTab(props: any) {
  const { companyName, setCompanyName, domain, theme, handleSaveSettings, handleSaveTheme } : any = props;
  return (
        <div className="grid gap-6 lg:grid-cols-2 max-w-4xl">
          <form onSubmit={handleSaveSettings} className="hrms-card p-6 rounded-[14px] space-y-4">
            <h3 className="text-[15px] font-bold text-slate-900">Company Settings</h3>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Company Name</label>
              <input 
                type="text" 
                className="hrms-input !py-2"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Company Domain</label>
              <input 
                type="text" 
                disabled 
                className="w-full p-2 border rounded bg-slate-50 text-slate-500 cursor-not-allowed font-mono"
                value={domain}
              />
            </div>
            <button type="submit" className="hrms-btn-primary !py-2 !px-4">
              Save Changes
            </button>
          </form>

          <div className="hrms-card p-6 rounded-[14px] space-y-4">
            <h3 className="text-[15px] font-bold text-slate-900">Appearance & Theme</h3>
            <div>
              <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Portal Accent Color</label>
              <div className="flex flex-wrap gap-3 mt-2">
                {THEME_SWATCHES.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSaveTheme(c.id)}
                    className={`group flex flex-col items-center gap-1.5 rounded-xl p-1.5 transition ${theme === c.id ? 'bg-slate-50' : ''}`}
                    title={`${c.label} theme`}
                    aria-pressed={theme === c.id}
                  >
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm ${theme === c.id ? 'ring-2 ring-offset-2 ring-slate-400' : ''}`}
                      style={{ background: `linear-gradient(135deg, ${c.primary}, ${c.secondary})` }}
                    >
                      {theme === c.id && <Check size={16} className="text-white" strokeWidth={3} />}
                    </span>
                    <span className={`text-[11px] font-semibold ${theme === c.id ? 'text-slate-900' : 'text-slate-500'}`}>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Live preview of how the portal looks in the current colour */}
            <div className="overflow-hidden rounded-xl border border-[var(--border)]">
              <div className="hrms-hero relative px-4 py-3 text-white">
                <div className="relative z-10 text-[12px] font-semibold">{companyName || 'Your company'} portal</div>
                <div className="relative z-10 text-[11px] text-white/75">This is what your employees see</div>
              </div>
              <div className="flex items-center gap-2 bg-white px-4 py-3">
                <span className="hrms-btn-primary !py-1.5 !px-3 !text-[12px] pointer-events-none">Primary button</span>
                <span className="rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-[11px] font-semibold text-primary">Badge</span>
                <span className="text-[12px] font-semibold text-primary">Link</span>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              The colour is saved for your company and applied to every admin and employee portal of your company.
            </p>
          </div>
        </div>
  );
}
