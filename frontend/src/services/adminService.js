import api from './api';

export const adminService = {
  getStats: async () => {
    const { data } = await api.get('/admin/stats');
    return data.data;
  },
  getUsers: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/admin/users', { params: cleanParams });
    return data.data;
  },
  updateUserStatus: async (userId, isActive) => {
    const { data } = await api.patch(`/admin/users/${userId}/status`, { isActive });
    return data.data;
  },
  getJobs: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/admin/jobs', { params: cleanParams });
    return data.data;
  },
  toggleJobStatus: async (jobId, isActive) => {
    const { data } = await api.patch(`/admin/jobs/${jobId}/status`, { isActive });
    return data.data;
  },
  deleteJob: async (jobId) => {
    const { data } = await api.delete(`/admin/jobs/${jobId}`);
    return data;
  }
};
