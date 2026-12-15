import { Panel, StatusPill, tableCls } from '../../components/ui';

export default function PayrollTab({ payrolls }: { payrolls: any[] }) {
  const money = (n: number) => `₹${Number(n || 0).toLocaleString()}`;
  return (
    <Panel title="My Monthly Payslips" bodyClassName="pt-3">
      <div className="overflow-x-auto">
        <table className={tableCls.table}>
          <thead>
            <tr className={tableCls.headRow}>
              <th className={tableCls.th}>Month</th>
              <th className={`${tableCls.th} text-right`}>Gross</th>
              <th className={`${tableCls.th} text-right`}>Deductions</th>
              <th className={`${tableCls.th} text-right`}>Net Salary</th>
              <th className={tableCls.th}>Status</th>
            </tr>
          </thead>
          <tbody className={tableCls.body}>
            {payrolls.map((p: any) => (
              <tr key={p.id} className={tableCls.row}>
                <td className={`${tableCls.td} font-semibold text-slate-900`}>
                  {new Date(p.period).toLocaleString('default', { month: 'long', year: 'numeric' })}
                </td>
                <td className={`${tableCls.td} text-right font-mono`}>{money(p.grossAmount)}</td>
                <td className={`${tableCls.td} text-right font-mono`}>{money(p.deductions)}</td>
                <td className={`${tableCls.td} text-right font-mono font-semibold text-primary`}>{money(p.netAmount)}</td>
                <td className={tableCls.td}><StatusPill status={p.status} /></td>
              </tr>
            ))}
            {payrolls.length === 0 && (
              <tr><td colSpan={5} className={tableCls.empty}>No payslips generated yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
