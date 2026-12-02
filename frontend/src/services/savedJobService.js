import api from './api';

export const savedJobService = {
  getSavedJobs: async () => {
    const { data } = await api.get('/saved-jobs');
    return data.data;
  },
  saveJob: async (jobId) => {
    const { data } = await api.post(`/saved-jobs/${jobId}`);
    return data.data;
  },
  unsaveJob: async (jobId) => {
    const { data } = await api.delete(`/saved-jobs/${jobId}`);
    return data;
  }
};
