import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, SquarePen } from 'lucide-react';
import { Banner } from '../../components/ui';
import { adminBase, displayNameFor } from '../../components/layout/navigation';
import { useCompanyDocuments } from '../employee/hooks/useCompanyDocuments';
import { useProfile } from './hooks/useProfile';
import IdCard from './IdCard';
import ProfileCard from './ProfileCard';
import ProfileStats from './ProfileStats';
import QuickOverview from './QuickOverview';
import RoleTabs, { tabsFor } from './RoleTabs';
import SetupChecklist from './SetupChecklist';
import { fullName } from './types';

const TITLES = { employee: 'Employee Profile', tenant_admin: 'Company Admin Profile', super_admin: 'Platform Admin Profile' };

/** "My Profile" for every role; with :employeeId in the route, an admin sees that employee. */
export default function ProfilePage({ user, activeModules }: { user: any; activeModules: string[] }) {
  const { employeeId } = useParams();
  const navigate = useNavigate();
  const { data, colleagues, error, save } = useProfile(employeeId);
  // A super admin looking at an employee has no list of just that company's documents.
  const documents = useCompanyDocuments(data?.role === 'employee' && !(employeeId && user?.role === 'super_admin'));
  const [params, setParams] = useSearchParams();
  // Changing the key remounts the open card in edit mode (Edit Profile button, checklist links).
  const [edit, setEdit] = useState({ tab: '', key: 0 });
  const [dialog, setDialog] = useState<'id' | 'checklist' | null>(null);

  if (error) return <Banner kind="error">{error}</Banner>;
  if (!data || !user) return <p className="text-[13.5px] text-slate-500">Loading profile…</p>;

  const tabs = tabsFor(data, !employeeId);
  const tab = tabs.find(([key]) => key === params.get('tab'))?.[0] || 'personal';
  const openTab = (next: string) => {
    setParams(next === 'personal' ? {} : { tab: next });
    setEdit({ tab: '', key: 0 });
  };
  const editTab = (next: string) => {
    openTab(next);
    setEdit((e) => ({ tab: next, key: e.key + Date.now() }));
    setDialog(null);
  };
  const editing = edit.tab === tab;
  const name = data.employee ? fullName(data.employee) : data.profile?.fullName || displayNameFor(data.account.email);

  return (
    <div className="grid items-start gap-[18px] lg:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="space-y-3">
        <ProfileCard
          data={data}
          name={name}
          own={!employeeId}
          roleLabel={!employeeId && user.role === 'super_admin' ? 'Super Admin' : undefined}
          save={save}
          onEdit={() => editTab('personal')}
          onIdCard={() => setDialog('id')}
          onChecklist={() => setDialog('checklist')}
        />
        <QuickOverview data={data} modules={activeModules} />
      </aside>

      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10.5px] text-slate-400">Dashboard / {employeeId ? 'Employees' : 'My Profile'}</p>
            <h2 className="text-[19px] font-bold tracking-tight text-slate-900">{TITLES[data.role]}</h2>
          </div>
          <div className="flex items-center gap-2">
            {employeeId && (
              <button type="button" onClick={() => navigate(`${adminBase(user.role)}/employees`)} className="hrms-btn-secondary"><ArrowLeft size={14} /> Back to My Team</button>
            )}
            <button type="button" onClick={() => editTab('personal')} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/5 px-2.5 py-1.5 text-[11.5px] font-medium text-primary hover:bg-primary/10">
              <SquarePen size={14} /> Edit Profile
            </button>
          </div>
        </div>

        <ProfileStats data={data} modules={activeModules} email={user.email} own={!employeeId} documents={documents} />

        <div className="hrms-card flex overflow-x-auto" role="tablist" aria-label="Profile sections">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => openTab(key)}
              className={`shrink-0 border-r border-[var(--border)] px-3 py-[14px] text-[12.5px] xl:px-[18px] transition last:border-r-0 ${
                tab === key ? 'bg-blue-50 font-semibold text-primary' : 'font-medium text-slate-500 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div role="tabpanel">
          <RoleTabs key={`${tab}-${editing ? edit.key : 0}`} data={data} user={user} employeeId={employeeId} tab={tab} documents={documents} colleagues={colleagues} save={save} startEditing={editing} />
        </div>
      </div>

      {dialog === 'id' && <IdCard data={data} name={name} onClose={() => setDialog(null)} />}
      {dialog === 'checklist' && <SetupChecklist data={data} onOpen={editTab} onClose={() => setDialog(null)} />}
    </div>
  );
}
