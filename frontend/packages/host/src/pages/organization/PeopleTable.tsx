import { tableCls } from '../../components/ui';
import { Avatar } from '../../components/ui/Avatar';
import { fullName } from '../../components/layout/useEmployeeOverview';
import type { StaffMember } from './types';

interface Props {
  people: StaffMember[];
  showCompany: boolean;
  /** Heading and cell of the columns after the person; the action column has an empty heading. */
  columns: [string, (person: StaffMember) => React.ReactNode][];
  /** Without its own card, for use inside a panel. */
  bare?: boolean;
}

export default function PeopleTable({ people, showCompany, columns, bare }: Props) {
  return (
    <div className={`relative overflow-x-auto ${bare ? '' : 'hrms-card'}`}>
      <table className={tableCls.table}>
        <thead>
          <tr className={tableCls.headRow}>
            <th className={tableCls.th}>Employee</th>
            {showCompany && <th className={tableCls.th}>Company</th>}
            <th className={tableCls.th}>Department</th>
            {columns.map(([heading]) => <th key={heading} className={tableCls.th}>{heading || <span className="sr-only">Actions</span>}</th>)}
          </tr>
        </thead>
        <tbody className={tableCls.body}>
          {people.map((person) => (
            <tr key={person.id} className={tableCls.row}>
              <td className={tableCls.td}>
                <span className="flex items-center gap-3">
                  <Avatar name={fullName(person)} className="h-8 w-8 shrink-0 rounded-full text-[11px]" />
                  <span>
                    <span className="block font-semibold text-slate-900">{fullName(person)}</span>
                    <span className="block text-[11.5px] text-slate-400">{person.designation || person.employeeCode}</span>
                  </span>
                </span>
              </td>
              {showCompany && <td className={tableCls.td}>{person.companyName}</td>}
              <td className={tableCls.td}>{person.department || '—'}</td>
              {columns.map(([heading, cell]) => <td key={heading} className={`${tableCls.td} ${heading ? '' : 'text-right'}`}>{cell(person)}</td>)}
            </tr>
          ))}
          {people.length === 0 && <tr><td colSpan={columns.length + 3} className={tableCls.empty}>No employees yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
