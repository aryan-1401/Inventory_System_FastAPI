import { request } from './client';

const BASE = '/api/v1/customers';

export const customersApi = {
  list: (skip = 0, limit = 100) =>
    request(`${BASE}?skip=${skip}&limit=${limit}`),
  get: (id) => request(`${BASE}/${id}`),
  create: (body) => request(BASE, { method: 'POST', body }),
  remove: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
};
