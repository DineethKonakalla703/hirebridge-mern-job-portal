import api from './api';

export const applicationService = {
  apply: async (jobId, coverLetter = '') => {
    const { data } = await api.post(`/applications/${jobId}`, { coverLetter });
    return data.data;
  },
  getMyApplications: async (params = {}) => {
    const { data } = await api.get('/applications/my', { params });
    return data.data;
  },
  withdrawApplication: async (applicationId) => {
    const { data } = await api.delete(`/applications/${applicationId}`);
    return data;
  },
  getApplicationsForJob: async (jobId, params = {}) => {
    const { data } = await api.get(`/applications/job/${jobId}`, { params });
    return data.data;
  },
  getRecruiterApplications: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    );
    const { data } = await api.get('/applications/recruiter', { params: cleanParams });
    return data.data;
  },
  updateStatus: async (applicationId, status, note = '') => {
    const { data } = await api.patch(`/applications/${applicationId}/status`, { status, note });
    return data.data;
  }
};
