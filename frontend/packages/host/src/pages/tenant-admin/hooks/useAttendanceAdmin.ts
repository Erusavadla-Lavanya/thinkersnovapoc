import { useState } from 'react';
import { apiRequest } from '../../../utils/api';

export function useAttendanceAdmin(deps: {
  setSuccess: (v: string) => void;
  setError: (v: string) => void;
  onChanged?: () => void;
}) {
  const { setSuccess, setError, onChanged } = deps;
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);

  const fetchAttendanceLogs = async () => {
    try {
      const data = await apiRequest('/attendance');
      setAttendanceLogs(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleCheckOutAttendance = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/attendance/${id}/checkout`, { method: 'POST' });
      setSuccess('Checked out employee successfully!');
      fetchAttendanceLogs();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to check out');
    }
  };

  const handleDeleteAttendance = async (id: string) => {
    if (!confirm('Are you sure you want to delete this attendance record?')) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/attendance/${id}`, { method: 'DELETE' });
      setSuccess('Attendance record deleted.');
      fetchAttendanceLogs();
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to delete record');
    }
  };

  const handleUpdateAttendanceNotes = async (id: string) => {
    const notes = prompt('Enter note details:');
    if (notes === null) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/attendance/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ notes }),
      });
      setSuccess('Notes updated.');
      fetchAttendanceLogs();
    } catch (err: any) {
      setError(err.message || 'Failed to update notes');
    }
  };

  return { attendanceLogs, setAttendanceLogs, fetchAttendanceLogs, handleCheckOutAttendance, handleDeleteAttendance, handleUpdateAttendanceNotes };
}
