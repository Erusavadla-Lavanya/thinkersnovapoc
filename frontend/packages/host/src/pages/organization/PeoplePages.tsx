import { useState } from 'react';
import { Award, BookOpen, CloudUpload, File, Monitor, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Banner, PageHeader, Panel, Pill, StatCard } from '../../components/ui';
import { adminBase } from '../../components/layout/navigation';
import { fullName } from '../../components/layout/useEmployeeOverview';
import type { CompanyDocument } from '../employee/hooks/useCompanyDocuments';
import { DocumentsTab } from '../profile/ExtraCards';
import { performanceCard } from '../profile/metrics';
import PeopleTable from './PeopleTable';
import ReviewForm from './ReviewForm';
import type { AdminRole, StaffMember } from './types';
import { useApiData } from './useApiData';

type Page = 'documents' | 'assets' | 'performance';
const TITLES: Record<Page, [string, string]> = {
  documents: ['Documents', 'Policies shared with employees and the documents they uploaded.'],
  assets: ['Assets', 'Equipment assigned to employees.'],
  performance: ['Performance', 'Review scores and learning progress of employees.'],
};

const average = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v != null);
  return known.length ? Math.round((known.reduce((a, b) => a + b, 0) / known.length) * 10) / 10 : null;
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const Empty = ({ children }: { children: string }) => <span className="text-slate-400">{children}</span>;
const RowButton = ({ onClick, label, children }: { onClick: () => void; label: string; children: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className="rounded-lg bg-primary/5 px-2.5 py-1 text-[11.5px] font-medium text-primary hover:bg-primary/10">{children}</button>
);

interface BodyProps {
  people: StaffMember[];
  role: AdminRole;
  openTab: (person: StaffMember, tab: string) => void;
  reload: () => Promise<void>;
}

function Documents({ people, role, openTab }: BodyProps) {
  const { data } = useApiData<CompanyDocument[]>('/rag/documents');
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard icon={File} tone="amber" value={data ? plural(data.length, 'file') : '—'} label="Company Documents" />
        <StatCard icon={Users} tone="blue" value={plural(people.reduce((n, p) => n + p.documents, 0), 'file')} label="Employee Documents" />
      </div>
      <DocumentsTab documents={data} />
      {/* Aadhaar, PAN and other personal files are for the employee and their own company only. */}
      {role === 'tenant_admin' && (
        <Panel title="Employee Documents" bodyClassName="pt-3">
          <PeopleTable bare people={people} showCompany={false} columns={[
            ['Uploaded', (p) => plural(p.documents, 'file')],
            ['', (p) => p.documents > 0 && <RowButton label={`Open documents of ${fullName(p)}`} onClick={() => openTab(p, 'documents')}>Open</RowButton>],
          ]} />
        </Panel>
      )}
    </>
  );
}

function Assets({ people, role, openTab }: BodyProps) {
  const equipped = people.filter((p) => p.assets.length).length;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Monitor} tone="purple" value={`${people.reduce((n, p) => n + p.assets.length, 0)} active`} label="Assets" />
        <StatCard icon={Users} tone="green" value={equipped} label="Employees with assets" />
        <StatCard icon={Users} tone="amber" value={people.length - equipped} label="Employees without assets" />
      </div>
      <PeopleTable people={people} showCompany={role === 'super_admin'} columns={[
        ['Assigned Assets', (p) => (p.assets.length ? (
          <span className="flex flex-wrap gap-1.5">{p.assets.map((a, i) => <span key={i} title={a.serial || undefined}><Pill small tone="purple">{a.name}</Pill></span>)}</span>
        ) : <Empty>None</Empty>)],
        ['', (p) => <RowButton label={`Manage assets of ${fullName(p)}`} onClick={() => openTab(p, 'assets')}>Manage</RowButton>],
      ]} />
    </>
  );
}

function Performance({ people, role, reload }: BodyProps) {
  const [reviewing, setReviewing] = useState<StaffMember | null>(null);
  const learning = average(people.map((p) => p.learningProgress));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Award} tone="amber" label="Average performance score" {...performanceCard(average(people.map((p) => p.performanceScore)))} />
        <StatCard icon={BookOpen} tone="green" label="Average learning progress" value={learning == null ? '—' : `${learning}%`} />
        <StatCard icon={Users} tone="blue" label="Waiting for a review" value={people.filter((p) => p.performanceScore == null).length} />
      </div>
      {reviewing && <ReviewForm key={reviewing.id} person={reviewing} onClose={() => setReviewing(null)} onSaved={reload} />}
      <PeopleTable people={people} showCompany={role === 'super_admin'} columns={[
        ['Manager', (p) => p.manager || <Empty>Not set</Empty>],
        ['Score', (p) => (p.performanceScore == null ? <Empty>No review</Empty> : (
          <span className="flex items-center gap-2 font-semibold text-slate-900">{p.performanceScore} / 5 <Pill small tone="amber">{performanceCard(p.performanceScore).badge}</Pill></span>
        ))],
        ['Learning', (p) => (p.learningProgress == null ? <Empty>—</Empty> : `${p.learningProgress}%`)],
        ['', (p) => <RowButton label={`Review ${fullName(p)}`} onClick={() => setReviewing(p)}>Review</RowButton>],
      ]} />
    </>
  );
}

const BODIES: Record<Page, React.ComponentType<BodyProps>> = { documents: Documents, assets: Assets, performance: Performance };

/** Documents, Assets and Performance for admins: their company, or all companies for a super admin. */
export default function PeoplePages({ page, role }: { page: Page; role: AdminRole }) {
  const navigate = useNavigate();
  const { data: people, error, reload } = useApiData<StaffMember[]>('/dashboard/people');
  const [title, subtitle] = TITLES[page];
  const Body = BODIES[page];

  return (
    <div className="mx-auto max-w-[1290px] space-y-5">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={page === 'documents' && <button type="button" onClick={() => navigate('/ai-assistant')} className="hrms-btn-primary !py-2"><CloudUpload size={15} /> Upload Doc</button>}
      />
      {error && <Banner kind="error">{error}</Banner>}
      {!people && !error && <p className="text-[13px] text-slate-400">Loading…</p>}
      {people && (
        <Body people={people} role={role} reload={reload} openTab={(person, tab) => navigate(`${adminBase(role)}/employees/${person.id}/profile?tab=${tab}`)} />
      )}
    </div>
  );
}
