import { request } from './client';

const BASE = '/api/v1/orders';

export const ordersApi = {
  list: (skip = 0, limit = 100) =>
    request(`${BASE}?skip=${skip}&limit=${limit}`),
  get: (id) => request(`${BASE}/${id}`),
  create: (body) => request(BASE, { method: 'POST', body }),
  update: (id, body) => request(`${BASE}/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`${BASE}/${id}`, { method: 'DELETE' }),
};
