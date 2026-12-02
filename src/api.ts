import type { AppState } from './types';

async function req<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erro no servidor' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getState: () => req<AppState>('/api/state'),
  updateSettings: (body: Partial<AppState['settings']>) =>
    req('/api/settings', { method: 'PUT', body: JSON.stringify(body) }),
  resetDb: (withSeed = true) =>
    req<AppState>('/api/reset', { method: 'POST', body: JSON.stringify({ withSeed }) }),

  // Coops
  createCoop: (body: Record<string, unknown>) =>
    req('/api/coops', { method: 'POST', body: JSON.stringify(body) }),
  updateCoop: (id: string, body: Record<string, unknown>) =>
    req(`/api/coops/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  addCoopTodo: (coopId: string, body: Record<string, unknown>) =>
    req(`/api/coops/${coopId}/checklist`, { method: 'POST', body: JSON.stringify(body) }),
  toggleCoopTodo: (coopId: string, todoId: string, completed: boolean) =>
    req(`/api/coops/${coopId}/checklist/${todoId}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    }),
  deleteCoopTodo: (coopId: string, todoId: string) =>
    req(`/api/coops/${coopId}/checklist/${todoId}`, { method: 'DELETE' }),
  resetCoopChecklist: (coopId: string) =>
    req(`/api/coops/${coopId}/reset-checklist`, { method: 'POST' }),

  // Flocks
  createFlock: (body: Record<string, unknown>) =>
    req('/api/flocks', { method: 'POST', body: JSON.stringify(body) }),
  updateFlock: (id: string, body: Record<string, unknown>) =>
    req(`/api/flocks/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Growth logs
  createGrowthLog: (body: Record<string, unknown>) =>
    req('/api/growth-logs', { method: 'POST', body: JSON.stringify(body) }),

  // Health events
  createHealthEvent: (body: Record<string, unknown>) =>
    req('/api/health-events', { method: 'POST', body: JSON.stringify(body) }),
  updateHealthEvent: (id: string, body: Record<string, unknown>) =>
    req(`/api/health-events/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Inventory & Purchases
  createInventoryItem: (body: Record<string, unknown>) =>
    req('/api/inventory', { method: 'POST', body: JSON.stringify(body) }),
  updateInventoryItem: (id: string, body: Record<string, unknown>) =>
    req(`/api/inventory/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  createPurchase: (body: Record<string, unknown>) =>
    req('/api/purchases', { method: 'POST', body: JSON.stringify(body) }),

  // Clients
  createClient: (body: Record<string, unknown>) =>
    req('/api/clients', { method: 'POST', body: JSON.stringify(body) }),
  updateClient: (id: string, body: Record<string, unknown>) =>
    req(`/api/clients/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Sales
  createSale: (body: Record<string, unknown>) =>
    req('/api/sales', { method: 'POST', body: JSON.stringify(body) }),
  updateSalePayment: (id: string, paidAmount: number) =>
    req(`/api/sales/${id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ paidAmount }),
    }),
};
