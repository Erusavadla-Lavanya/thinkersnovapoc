import { useState } from 'react';
import { apiRequest } from '../../../utils/api';

export function useEmployeesAdmin(deps: {
  setSuccess: (v: string) => void;
  setError: (v: string) => void;
  onChanged?: () => void;
}) {
  const { setSuccess, setError, onChanged } = deps;
  const [employees, setEmployees] = useState<any[]>([]);
  const [empCode, setEmpCode] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dept, setDept] = useState('');
  const [designation, setDesignation] = useState('');
  const [salary, setSalary] = useState('');
  const [deductions, setDeductions] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEmp, setEditingEmp] = useState<any | null>(null);

  const fetchEmployees = async () => {
    try {
      const data = await apiRequest('/employees');
      setEmployees(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load employees');
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!empCode.trim() || !firstName.trim() || !lastName.trim() || !email.trim()) {
      setError('Please fill in employee code, names and email address.');
      return;
    }
    if (password && password.length < 8) {
      setError('Login password must be at least 8 characters (or leave it blank for a generated one).');
      return;
    }

    try {
      const created = await apiRequest('/employees', {
        method: 'POST',
        body: JSON.stringify({
          employeeCode: empCode,
          firstName,
          lastName,
          email,
          department: dept,
          designation,
          password: password || undefined,
          monthlySalary: salary === '' ? undefined : Number(salary),
          monthlyDeductions: deductions === '' ? undefined : Number(deductions),
        }),
      });

      setSuccess(
        created?.temporaryPassword
          ? `Employee "${firstName} ${lastName}" added. Temporary password (share it securely, shown once): ${created.temporaryPassword}`
          : `Employee "${firstName} ${lastName}" added! Auth login generated.`,
      );
      setEmpCode('');
      setFirstName('');
      setLastName('');
      setEmail('');
      setPassword('');
      setDept('');
      setDesignation('');
      setSalary('');
      setDeductions('');
      setShowAddForm(false);
      fetchEmployees();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to add employee');
    }
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    setError('');
    setSuccess('');

    try {
      await apiRequest(`/employees/${editingEmp.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          firstName: editingEmp.firstName,
          lastName: editingEmp.lastName,
          department: editingEmp.department,
          designation: editingEmp.designation,
          monthlySalary:
            editingEmp.monthlySalary === '' || editingEmp.monthlySalary == null
              ? undefined
              : Number(editingEmp.monthlySalary),
          monthlyDeductions:
            editingEmp.monthlyDeductions === '' || editingEmp.monthlyDeductions == null
              ? undefined
              : Number(editingEmp.monthlyDeductions),
        }),
      });

      setSuccess(`Employee profile updated successfully.`);
      setEditingEmp(null);
      fetchEmployees();
    } catch (err: any) {
      setError(err.message || 'Failed to update employee');
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee? This will also remove their auth login credentials.')) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/employees/${id}`, { method: 'DELETE' });
      setSuccess('Employee deleted successfully.');
      fetchEmployees();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to delete employee.');
    }
  };

  return {
    employees, setEmployees,
    empCode, setEmpCode, firstName, setFirstName, lastName, setLastName,
    email, setEmail, password, setPassword, dept, setDept,
    designation, setDesignation, salary, setSalary, deductions, setDeductions, showAddForm, setShowAddForm,
    editingEmp, setEditingEmp,
    fetchEmployees, handleCreateEmployee, handleUpdateEmployee, handleDeleteEmployee,
  };
}
