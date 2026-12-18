import { Users } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { NotSetUp, PageHeader, Panel } from '../../components/ui';
import type { EmployeeOverview } from '../../components/layout/useEmployeeOverview';
import MyDocuments from '../profile/MyDocuments';
import TeamPage from './TeamPage';

function Documents() {
  return <Panel title="My Documents"><MyDocuments /></Panel>;
}

const PAGES: Record<string, { title: string; subtitle: string; body: React.ComponentType<{ overview: EmployeeOverview }> }> = {
  documents: { title: 'Documents', subtitle: 'Your own documents, such as PAN, Aadhaar and certificates.', body: Documents },
  team: { title: 'My Team', subtitle: 'Your manager, the people who report to you and your colleagues.', body: TeamPage },
};

/** Shown instead of the dashboard when the server has no employee data for this account. */
export const NoEmployeeRecord = ({ message }: { message: string }) => (
  <NotSetUp icon={Users} title="Your dashboard is not available">{message}</NotSetUp>
);

/** The employee pages of the menu, picked by the last part of the path. */
export default function InfoPages({ overview }: { overview: EmployeeOverview | null }) {
  const page = PAGES[useLocation().pathname.split('/').pop() || ''];
  if (!page) return null;
  const Body = page.body;
  return (
    <div className="mx-auto max-w-[1290px] space-y-5">
      <PageHeader title={page.title} subtitle={page.subtitle} />
      {overview ? <Body overview={overview} /> : <p className="text-[13px] text-slate-400">Loading…</p>}
    </div>
  );
}
