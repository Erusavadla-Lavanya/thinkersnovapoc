import { PageHeader } from '../../components/ui';
import { AccessCard } from './RoleTabs';
import SecurityTab from './SecurityTab';

/** Settings of the menu: sign-in, password and what the role may do. */
export default function AccountSettings({ user }: { user: any }) {
  if (!user) return null;
  return (
    <div className="mx-auto max-w-[1290px] space-y-5">
      <PageHeader title="Settings" subtitle="Your sign-in and access." />
      <SecurityTab user={user} />
      <AccessCard title="Access" permissions={user.permissions || []} />
    </div>
  );
}
