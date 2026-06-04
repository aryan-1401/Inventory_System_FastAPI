const API_BASE = import.meta.env.VITE_API_URL ?? '';

function formatError(data, status) {
  if (!data) return `Request failed (${status})`;
  if (typeof data.message === 'string') return data.message;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((e) => e.msg).join(', ');
  }
  return JSON.stringify(data);
}

export async function request(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(formatError(data, res.status));
  return data;
}

export const healthApi = {
  check: () => request('/health'),
};
