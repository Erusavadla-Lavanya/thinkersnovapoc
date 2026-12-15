import { useState } from 'react';
import { apiRequest } from '../../../utils/api';

export function useLeaveAdmin(deps: { setSuccess: (v: string) => void; setError: (v: string) => void }) {
  const { setSuccess, setError } = deps;
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);

  const fetchLeaveRequests = async () => {
    try {
      const data = await apiRequest('/leave');
      setLeaveRequests(data);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleUpdateLeaveStatus = async (id: string, status: 'approved' | 'rejected') => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/leave/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setSuccess(`Leave request successfully ${status}!`);
      fetchLeaveRequests();
    } catch (err: any) {
      setError(err.message || 'Failed to update leave status');
    }
  };

  return { leaveRequests, setLeaveRequests, fetchLeaveRequests, handleUpdateLeaveStatus };
}
