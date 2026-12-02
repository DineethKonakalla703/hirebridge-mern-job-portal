import api from './api';

export const candidateService = {
  getDashboard: async () => {
    const { data } = await api.get('/candidates/dashboard');
    return data.data;
  },
  getProfile: async () => {
    const { data } = await api.get('/candidates/profile');
    return data.data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/candidates/profile', payload);
    return data.data;
  },
  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    const { data } = await api.post('/candidates/resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data.data;
  },
  deleteResume: async () => {
    const { data } = await api.delete('/candidates/resume');
    return data;
  },
  openResumeBlob: async (candidateId) => {
    const response = await api.get(`/candidates/resume/${candidateId}`, {
      responseType: 'blob'
    });
    const fileBlob = new Blob([response.data], { type: 'application/pdf' });
    const fileUrl = URL.createObjectURL(fileBlob);
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
  }
};
