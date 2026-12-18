import { useLocation, useNavigate } from 'react-router-dom';
import { Edit, Plus, Trash2, UserCircle } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import { Avatar } from '../../components/ui/Avatar';

export default function EmployeesTab(props: any) {
  const { employees, empCode, setEmpCode, firstName, setFirstName, lastName, setLastName, email, setEmail, password, setPassword, dept, setDept, designation, setDesignation, salary, setSalary, deductions, setDeductions, showAddForm, setShowAddForm, editingEmp, setEditingEmp, handleCreateEmployee, handleUpdateEmployee, handleDeleteEmployee } : any = props;
  const navigate = useNavigate();
  const base = useLocation().pathname.startsWith('/admin') ? '/admin' : '/company';
  return (
        <div className="space-y-5">
          <PageHeader
            title="My Team"
            subtitle={base === '/admin' ? 'Employees of all companies. New employees are added by their own company admin.' : 'Everyone in your company.'}
            actions={base !== '/admin' && (
              <button onClick={() => setShowAddForm(!showAddForm)} className="hrms-btn-primary !py-2">
                <Plus size={16} />
                Add New Employee
              </button>
            )}
          />

          {showAddForm && (
            <form onSubmit={handleCreateEmployee} className="bg-slate-50 border p-5 rounded-[14px] space-y-4 max-w-2xl">
              <h4 className="font-bold text-slate-800">Add Employee & Create Login Credentials</h4>
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Employee Code</label>
                  <input 
                    type="text" 
                    placeholder="e.g. EMP-099" 
                    className="hrms-input !py-2"
                    value={empCode}
                    onChange={(e) => setEmpCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Email Address</label>
                  <input 
                    type="email" 
                    placeholder="e.g. employee@comp.com" 
                    className="hrms-input !py-2"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Login Password (Optional)</label>
                  <input 
                    type="password" 
                    placeholder="Leave blank for auto password" 
                    className="hrms-input !py-2"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">First Name</label>
                  <input 
                    type="text" 
                    placeholder="First Name" 
                    className="hrms-input !py-2"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Last Name</label>
                  <input 
                    type="text" 
                    placeholder="Last Name" 
                    className="hrms-input !py-2"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Department</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Engineering" 
                    className="hrms-input !py-2"
                    value={dept}
                    onChange={(e) => setDept(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Designation</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Analyst" 
                    className="hrms-input !py-2"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Monthly Salary (gross)</label>
                  <input 
                    type="number" min="0" step="0.01"
                    placeholder="e.g. 75000" 
                    className="hrms-input !py-2"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Monthly Deductions</label>
                  <input 
                    type="number" min="0" step="0.01"
                    placeholder="e.g. 3500" 
                    className="hrms-input !py-2"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-primary text-white font-semibold py-1.5 px-3 rounded hover:opacity-90 transition text-sm">Save Employee</button>
                <button type="button" onClick={() => setShowAddForm(false)} className="hrms-btn-secondary">Cancel</button>
              </div>
            </form>
          )}

          {editingEmp && (
            <form onSubmit={handleUpdateEmployee} className="bg-amber-50 border border-amber-200 p-5 rounded-[14px] space-y-4 max-w-2xl">
              <h4 className="font-bold text-amber-900">Edit Employee: {editingEmp.employeeCode}</h4>
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">First Name</label>
                  <input 
                    type="text" 
                    className="hrms-input !py-2"
                    value={editingEmp.firstName}
                    onChange={(e) => setEditingEmp({ ...editingEmp, firstName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Last Name</label>
                  <input 
                    type="text" 
                    className="hrms-input !py-2"
                    value={editingEmp.lastName}
                    onChange={(e) => setEditingEmp({ ...editingEmp, lastName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Department</label>
                  <input 
                    type="text" 
                    className="hrms-input !py-2"
                    value={editingEmp.department || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, department: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Designation</label>
                  <input 
                    type="text" 
                    className="hrms-input !py-2"
                    value={editingEmp.designation || ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, designation: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Monthly Salary (gross)</label>
                  <input 
                    type="number" min="0" step="0.01"
                    placeholder="e.g. 75000" 
                    className="hrms-input !py-2"
                    value={editingEmp.monthlySalary ?? ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, monthlySalary: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Monthly Deductions</label>
                  <input 
                    type="number" min="0" step="0.01"
                    placeholder="e.g. 3500" 
                    className="hrms-input !py-2"
                    value={editingEmp.monthlyDeductions ?? ''}
                    onChange={(e) => setEditingEmp({ ...editingEmp, monthlyDeductions: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-amber-600 text-white font-semibold py-1.5 px-3 rounded hover:bg-amber-700 transition text-sm">Update Profile</button>
                <button type="button" onClick={() => setEditingEmp(null)} className="hrms-btn-secondary">Cancel</button>
              </div>
            </form>
          )}

          <div className="hrms-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Code</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Name</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Email</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Department</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Designation</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp: any) => (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition">
                    <td className="p-4 font-mono font-bold text-sm text-slate-900">{emp.employeeCode}</td>
                    <td className="p-4">
                      <span className="flex items-center gap-3">
                        <Avatar name={`${emp.firstName} ${emp.lastName}`} className="h-8 w-8 shrink-0 rounded-full text-[11px]" />
                        <span>
                          <span className="block font-semibold text-slate-900">{emp.firstName} {emp.lastName}</span>
                          {emp.company && <span className="block text-xs text-slate-400">{emp.company.name}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="p-4 text-slate-600">{emp.email}</td>
                    <td className="p-4 text-slate-600">{emp.department || 'N/A'}</td>
                    <td className="p-4 text-slate-600">{emp.designation || 'N/A'}</td>
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-1">
                        <button
                          onClick={() => navigate(`${base}/employees/${emp.id}/profile`)}
                          className="p-1.5 text-primary hover:bg-slate-100 rounded transition"
                          title="View Profile"
                        >
                          <UserCircle size={16} />
                        </button>
                        <button 
                          onClick={() => setEditingEmp(emp)}
                          className="p-1.5 text-primary hover:bg-slate-100 rounded transition"
                          title="Edit Employee"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteEmployee(emp.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition"
                          title="Delete Employee"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
  );
}
