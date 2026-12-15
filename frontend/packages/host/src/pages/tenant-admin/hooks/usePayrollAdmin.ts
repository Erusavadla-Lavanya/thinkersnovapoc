import { useState } from 'react';
import { apiRequest } from '../../../utils/api';

export function usePayrollAdmin(deps: {
  setSuccess: (v: string) => void;
  setError: (v: string) => void;
  onChanged?: () => void;
}) {
  const { setSuccess, setError, onChanged } = deps;
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [payrollMonth, setPayrollMonth] = useState('07');
  const [payrollYear, setPayrollYear] = useState('2026');
  const [payrollGross, setPayrollGross] = useState('');
  const [payrollDeductions, setPayrollDeductions] = useState('');
  const [showPayrollForm, setShowPayrollForm] = useState(false);

  const fetchPayrolls = async () => {
    try {
      const data = await apiRequest('/payroll');
      setPayrolls(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleCreatePayroll = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!selectedEmployeeId || !payrollGross.trim() || !payrollDeductions.trim()) {
      setError('Please fill in all payroll fields.');
      return;
    }
    const gross = parseFloat(payrollGross);
    const deductions = parseFloat(payrollDeductions);
    const net = gross - deductions;
    const periodDate = new Date(parseInt(payrollYear), parseInt(payrollMonth) - 1, 1).toISOString();

    try {
      await apiRequest('/payroll', {
        method: 'POST',
        body: JSON.stringify({
          employeeId: selectedEmployeeId,
          period: periodDate,
          grossAmount: gross,
          deductions,
          netAmount: net,
          status: 'processed',
        }),
      });
      setSuccess('Payroll generated successfully!');
      setSelectedEmployeeId('');
      setPayrollGross('');
      setPayrollDeductions('');
      setShowPayrollForm(false);
      fetchPayrolls();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to process payroll');
    }
  };

  const handleMarkPayrollPaid = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/payroll/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'paid' }),
      });
      setSuccess('Payroll status updated to paid!');
      fetchPayrolls();
    } catch (err: any) {
      setError(err.message || 'Failed to update status');
    }
  };

  const handleDeletePayroll = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payroll record?')) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/payroll/${id}`, { method: 'DELETE' });
      setSuccess('Payroll record deleted.');
      fetchPayrolls();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to delete payroll');
    }
  };

  return {
    payrolls, setPayrolls,
    selectedEmployeeId, setSelectedEmployeeId,
    payrollMonth, setPayrollMonth, payrollYear, setPayrollYear,
    payrollGross, setPayrollGross, payrollDeductions, setPayrollDeductions,
    showPayrollForm, setShowPayrollForm,
    fetchPayrolls, handleCreatePayroll, handleMarkPayrollPaid, handleDeletePayroll,
  };
}
