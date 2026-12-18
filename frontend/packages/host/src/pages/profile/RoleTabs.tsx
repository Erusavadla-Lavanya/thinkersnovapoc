import { Building2, UserRound } from 'lucide-react';
import { Panel, Pill } from '../../components/ui';
import { initials } from '../../components/ui/Avatar';
import { ROLE_LABELS } from '../../components/layout/navigation';
import type { CompanyDocument } from '../employee/hooks/useCompanyDocuments';
import AddressTab from './AddressTab';
import AssetsTab from './AssetsTab';
import { DocumentsTab } from './ExtraCards';
import MyDocuments from './MyDocuments';
import SensitiveCard from './SensitiveCard';
import SectionCard from './SectionCard';
import SecurityTab from './SecurityTab';
import { adminPersonalGroups, companyGroups, contactGroups, employeePersonalGroups, employmentGroups } from './fields';
import { formatDate, fullName, type Person, type ProfileData, type SaveProfile } from './types';

const TABS: Record<string, [string, string][]> = {
  employee: [
    ['personal', 'Personal'], ['employment', 'Employment'], ['emergency', 'Emergency'],
    ['address', 'Address'], ['documents', 'Documents'], ['assets', 'Assets'], ['organization', 'Organization'], ['security', 'Security'],
  ],
  tenant_admin: [['personal', 'Personal'], ['company', 'Company'], ['access', 'Access'], ['security', 'Security']],
  super_admin: [['personal', 'Personal'], ['access', 'Platform access'], ['security', 'Security']],
};

/** An admin looking at an employee does not get that person's Security tab. */
export const tabsFor = (data: ProfileData, own: boolean) => TABS[data.role].filter(([key]) => own || key !== 'security');

const PersonCard = ({ person }: { person: Person }) => (
  <div className="flex w-fit min-w-[190px] max-w-full items-center gap-3 rounded-[10px] border border-[var(--border)] bg-slate-50 px-3 py-2.5">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-[12px] font-bold text-white">
      {initials(fullName(person))}
    </span>
    <div className="min-w-0">
      <div className="truncate text-[12.5px] font-semibold text-slate-900">{fullName(person)}</div>
      <div className="truncate text-[11px] text-slate-400">{person.designation || 'No designation'}</div>
    </div>
  </div>
);

const People = ({ title, people, empty }: { title: string; people: Person[]; empty: string }) => (
  <section className="hrms-card p-6">
    <h3 className="mb-4 text-[15px] font-bold text-slate-900">{title}</h3>
    {people.length === 0 && <p className="text-[13px] text-slate-500">{empty}</p>}
    <div className="flex flex-wrap gap-3">{people.map((person) => <PersonCard key={person.id} person={person} />)}</div>
  </section>
);

export const AccessCard = ({ title, permissions }: { title: string; permissions: string[] }) => (
  <section className="hrms-card p-6">
    <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
    <p className="mb-4 mt-0.5 text-[12px] text-slate-500">What your role is allowed to do</p>
    <div className="flex flex-wrap gap-2">
      {permissions.map((permission) => {
        const [area, action] = permission.split(':');
        return (
          <Pill key={permission} tone={action === 'write' ? 'blue' : 'slate'}>
            <span className="capitalize">{area}</span>: {action === 'write' ? 'manage' : 'view'}
          </Pill>
        );
      })}
    </div>
  </section>
);

interface Props {
  data: ProfileData;
  /** The signed-in account. */
  user: any;
  /** Set when an admin looks at an employee. */
  employeeId?: string;
  tab: string;
  documents: CompanyDocument[] | null;
  colleagues: Person[];
  save: SaveProfile;
  startEditing: boolean;
}

export default function RoleTabs({ data, user, employeeId, tab, documents, colleagues, save, startEditing }: Props) {
  const { profile, employee, company, account, canEditHrFields: hr } = data;
  const updated = profile?.updatedAt
    ? `Last updated ${formatDate(profile.updatedAt)}${profile.updatedBy ? ` · by ${profile.updatedBy}` : ''}`
    : undefined;
  const employmentUpdated = profile?.employmentUpdatedAt
    ? `Last updated ${formatDate(profile.employmentUpdatedAt)} · by ${profile.employmentUpdatedBy}`
    : updated;
  const manager: Person | undefined = profile?.manager || undefined;

  switch (tab) {
    case 'personal':
      return (
        <div className="space-y-3">
          <SectionCard
            title="Personal Information"
            subtitle={updated}
            icon={UserRound}
            tinted
            groups={employee ? employeePersonalGroups(hr) : adminPersonalGroups}
            values={{
              ...profile,
              email: account.email,
              name: employee && fullName(employee),
              employeeCode: employee?.employeeCode,
              roleLabel: ROLE_LABELS[data.role],
            }}
            onSave={save}
            startEditing={startEditing}
          />
          {employee && data.canSeeIdentity && <SensitiveCard pan={profile?.panMasked} aadhaar={profile?.aadhaarMasked} employeeId={employeeId} enabled={Boolean(data.abilities?.identity)} save={save} />}
        </div>
      );
    case 'employment':
      return (
        <SectionCard
          title="Employment Information"
          subtitle={hr || profile?.employmentUpdatedAt ? employmentUpdated : 'Managed by your company admin'}
          groups={employmentGroups(hr, colleagues.length ? colleagues : manager ? [manager] : [])}
          values={{ ...profile, ...employee, status: 'Active' }}
          onSave={hr ? save : undefined}
          startEditing={startEditing}
          footer={
            <div className="mt-5 border-t border-[var(--border)] pt-5">
              <h4 className="mb-2.5 text-[9.5px] font-medium uppercase tracking-[0.08em] text-slate-400">Reporting manager</h4>
              {manager ? <PersonCard person={manager} /> : <p className="text-[13px] text-slate-400">Not set</p>}
            </div>
          }
        />
      );
    case 'emergency':
      return (
        <div className="space-y-4">
          <SectionCard title="Primary Emergency Contact" groups={contactGroups} values={profile?.primaryContact || {}} onSave={(v) => save({ primaryContact: v })} startEditing={startEditing} />
          <SectionCard title="Secondary Contact" groups={contactGroups} values={profile?.secondaryContact || {}} onSave={(v) => save({ secondaryContact: v })} />
        </div>
      );
    case 'address':
      return <AddressTab profile={profile} save={save} startEditing={startEditing} />;
    case 'documents':
      return (
        <div className="space-y-4">
          {data.canSeeIdentity && <Panel title={employeeId ? 'Personal Documents' : 'My Documents'}><MyDocuments employeeId={employeeId} /></Panel>}
          <DocumentsTab documents={documents} />
        </div>
      );
    case 'assets':
      return <AssetsTab assets={profile?.assets || []} canEdit={hr} save={save} />;
    case 'organization':
      return (
        <div className="space-y-4">
          <People title="Reporting manager" people={manager ? [manager] : []} empty="No reporting manager has been set." />
          <People title="Reporting team" people={data.directReports || []} empty="No team members report here yet." />
        </div>
      );
    case 'company':
      return (
        <SectionCard
          title="Company"
          icon={Building2}
          tinted
          subtitle="Change the company name and theme in Settings & Customization"
          groups={companyGroups}
          values={{ ...company, moduleList: company?.modules?.join(', ') }}
        />
      );
    case 'access':
      return <AccessCard title={data.role === 'super_admin' ? 'Platform access' : 'Access'} permissions={data.permissions} />;
    default:
      return (
        <div className="space-y-4">
          <SecurityTab user={user} lastLoginAt={account.email === user.email ? account.lastLoginAt : null} />
          {employee && <AccessCard title="Access" permissions={user.permissions || []} />}
        </div>
      );
  }
}
