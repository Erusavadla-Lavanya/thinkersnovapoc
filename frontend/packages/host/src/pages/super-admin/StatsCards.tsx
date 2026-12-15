import { CheckCircle, AlertTriangle } from 'lucide-react';
import { StatCard } from '../../components/ui';

export default function StatsCards(props: any) {
  const { activeTenantsCount, suspendedTenantsCount }: any = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatCard icon={CheckCircle} tone="green" value={activeTenantsCount} label="Active Tenants" badge="Live" />
      <StatCard icon={AlertTriangle} tone="rose" value={suspendedTenantsCount} label="Suspended Tenants" badge="Inactive" />
      {/* Platform Logs card disabled together with System Settings & Logs.
      <StatCard icon={Terminal} tone="slate" value={logs.length} label="Platform Logs" badge="Audit" /> */}
    </div>
  );
}
