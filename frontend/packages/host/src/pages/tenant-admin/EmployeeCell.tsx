/** Name and code of the employee in admin tables; the company too when the list covers all companies. */
export default function EmployeeCell({ employee, fallback }: { employee: any; fallback: string }) {
  return (
    <td className="p-4">
      <div className="font-semibold text-slate-900">{employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown Employee'}</div>
      <div className="text-xs text-slate-500 font-mono">{employee?.employeeCode || fallback}</div>
      {employee?.company && <div className="text-xs text-slate-400">{employee.company.name}</div>}
    </td>
  );
}
