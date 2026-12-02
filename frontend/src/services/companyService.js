import api from './api';

export const companyService = {
  getCompanies: async () => {
    const { data } = await api.get('/companies');
    return data.data;
  },
  getMyCompany: async () => {
    const { data } = await api.get('/companies/my');
    return data.data;
  },
  saveMyCompany: async (payload) => {
    const { data } = await api.put('/companies/my', payload);
    return data.data;
  }
};
