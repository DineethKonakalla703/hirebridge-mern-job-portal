import api from './api';

export const jobService = {
  getJobs: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/jobs', { params: cleanParams });
    return data.data;
  },
  getJobById: async (id) => {
    const { data } = await api.get(`/jobs/${id}`);
    return data.data;
  },
  createJob: async (payload) => {
    const { data } = await api.post('/jobs', payload);
    return data.data;
  },
  updateJob: async (id, payload) => {
    const { data } = await api.put(`/jobs/${id}`, payload);
    return data.data;
  },
  toggleJobStatus: async (id, isActive) => {
    const { data } = await api.patch(`/jobs/${id}/status`, { isActive });
    return data.data;
  },
  deleteJob: async (id) => {
    const { data } = await api.delete(`/jobs/${id}`);
    return data;
  },
  getRecruiterJobs: async () => {
    const { data } = await api.get('/jobs/recruiter/my');
    return data.data;
  },
  getRecruiterStats: async () => {
    const { data } = await api.get('/jobs/recruiter/stats');
    return data.data;
  }
};
