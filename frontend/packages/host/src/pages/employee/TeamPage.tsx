import { useEffect, useState } from 'react';
import { Avatar } from '../../components/ui/Avatar';
import { Panel, tableCls } from '../../components/ui';
import { fullName, type EmployeeOverview, type Person } from '../../components/layout/useEmployeeOverview';
import { apiRequest } from '../../utils/api';

/** A colleague from the company directory: GET /employees never sends salary to employees. */
interface Colleague extends Person {
  email: string;
  department?: string | null;
}

const PersonRow = ({ person }: { person: Person }) => (
  <div className="flex items-center gap-3 py-2.5">
    <Avatar name={fullName(person)} className="h-9 w-9 rounded-full text-[12px]" />
    <div>
      <div className="text-[13px] font-semibold text-slate-900">{fullName(person)}</div>
      <div className="text-[11.5px] text-slate-500">{person.designation || '—'}</div>
    </div>
  </div>
);

/** Colleagues in the employee's department, or in the whole company when no department is set. */
function useColleagues(overview: EmployeeOverview) {
  const [colleagues, setColleagues] = useState<Colleague[] | null>(null);
  const { id, department } = overview.employee;
  useEffect(() => {
    let cancelled = false;
    apiRequest('/employees')
      .then((list: Colleague[]) => {
        const same = (c: Colleague) => !department || (c.department || '').toLowerCase() === department.toLowerCase();
        if (!cancelled) setColleagues(list.filter((c) => c.id !== id && same(c)));
      })
      .catch(() => !cancelled && setColleagues([]));
    return () => {
      cancelled = true;
    };
  }, [id, department]);
  return colleagues;
}

function Colleagues({ overview }: { overview: EmployeeOverview }) {
  const colleagues = useColleagues(overview);
  const department = overview.employee.department;
  const title = department ? `Colleagues in ${department}` : 'Colleagues';
  return (
    <Panel title={`${title}${colleagues ? ` (${colleagues.length})` : ''}`} bodyClassName="pt-3">
      <div className="overflow-x-auto">
        <table className={tableCls.table}>
          <thead>
            <tr className={tableCls.headRow}>
              <th className={tableCls.th}>Name</th>
              <th className={tableCls.th}>Designation</th>
              <th className={tableCls.th}>Email</th>
            </tr>
          </thead>
          <tbody className={tableCls.body}>
            {colleagues?.map((c) => (
              <tr key={c.id} className={tableCls.row}>
                <td className={tableCls.td}>
                  <span className="flex items-center gap-3">
                    <Avatar name={fullName(c)} className="h-8 w-8 shrink-0 rounded-full text-[11px]" />
                    <span className="font-semibold text-slate-900">{fullName(c)}</span>
                  </span>
                </td>
                <td className={tableCls.td}>{c.designation || '—'}</td>
                <td className={tableCls.td}>
                  <a href={`mailto:${c.email}`} className="text-primary hover:underline">{c.email}</a>
                </td>
              </tr>
            ))}
            {!colleagues && <tr><td colSpan={3} className={tableCls.empty}>Loading…</td></tr>}
            {colleagues?.length === 0 && <tr><td colSpan={3} className={tableCls.empty}>No colleagues yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/** My Team for an employee: manager, direct reports and colleagues. */
export default function TeamPage({ overview }: { overview: EmployeeOverview }) {
  const { manager, directReports } = overview;
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Reports to">
          {manager ? <PersonRow person={manager} /> : <p className="text-[13px] text-slate-400">No reporting manager has been set.</p>}
        </Panel>
        <Panel title={`Direct reports (${directReports.length})`}>
          {directReports.length ? (
            <div className="divide-y divide-slate-100">{directReports.map((person) => <PersonRow key={person.id} person={person} />)}</div>
          ) : (
            <p className="text-[13px] text-slate-400">Nobody reports to you.</p>
          )}
        </Panel>
      </div>
      <Colleagues overview={overview} />
    </div>
  );
}
