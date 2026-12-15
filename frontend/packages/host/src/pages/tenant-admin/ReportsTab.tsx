export default function ReportsTab(props: any) {
  const { employees, payrolls } : any = props;

  const deptCounts = (employees || []).reduce((acc: any, emp: any) => {
    const dept = emp.department || 'Unspecified';
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});

  const monthly = (payrolls || []).reduce((acc: any, p: any) => {
    const d = new Date(p.period);
    const key = `${d.toLocaleString('default', { month: 'long' })} ${d.getFullYear()}`;
    if (!acc[key]) acc[key] = { total: 0, paid: 0 };
    acc[key].total += Number(p.netAmount) || 0;
    if (p.status === 'paid') acc[key].paid += Number(p.netAmount) || 0;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h3 className="text-[20px] font-bold tracking-tight text-slate-900">Organization Reports Summary</h3>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="hrms-card rounded-[14px] p-5 space-y-4">
          <h4 className="font-semibold text-slate-700">Department Headcount Distribution</h4>
          <div className="space-y-2 text-sm">
            {Object.keys(deptCounts).length === 0 && (
              <p className="text-slate-400 italic">No employee records yet.</p>
            )}
            {Object.entries(deptCounts).map(([dept, count]: any) => (
              <div key={dept} className="flex justify-between border-b pb-1">
                <span>{dept}</span>
                <span className="font-semibold">{count} employee{count === 1 ? '' : 's'}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="hrms-card rounded-[14px] p-5 space-y-4">
          <h4 className="font-semibold text-slate-700">Monthly Payroll Disbursements</h4>
          <div className="space-y-2 text-sm">
            {Object.keys(monthly).length === 0 && (
              <p className="text-slate-400 italic">No payroll records yet.</p>
            )}
            {Object.entries(monthly).map(([month, v]: any) => (
              <div key={month} className="flex justify-between border-b pb-1">
                <span>{month}</span>
                <span className="font-semibold">
                  ₹ {v.total.toLocaleString()} ({v.paid === v.total ? 'Paid' : 'Partial'})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
