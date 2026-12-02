import type { AppState } from './types';
import { localMutations, readLocalState } from './utils/localStore';

let useLocalOnly = typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

export function setFirebaseSyncActive(active: boolean) {
  if (active) useLocalOnly = true;
}

async function req<T>(url: string, options: RequestInit | undefined, fallback: () => T): Promise<T> {
  if (useLocalOnly) {
    return fallback();
  }
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!res.ok) {
      if (res.status === 404 || res.status === 405) {
        useLocalOnly = true;
        return fallback();
      }
      const err = await res.json().catch(() => ({ error: 'Erro no servidor' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  } catch {
    useLocalOnly = true;
    return fallback();
  }
}

export const api = {
  getState: () => req<AppState>('/api/state', undefined, () => readLocalState()),
  updateSettings: (body: Partial<AppState['settings']>) =>
    req('/api/settings', { method: 'PUT', body: JSON.stringify(body) }, () =>
      localMutations.updateSettings(body)
    ),
  resetDb: (withSeed = true) =>
    req<AppState>('/api/reset', { method: 'POST', body: JSON.stringify({ withSeed }) }, () =>
      localMutations.reset(withSeed)
    ),

  // Coops
  createCoop: (body: Record<string, unknown>) =>
    req('/api/coops', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createCoop(body)
    ),
  updateCoop: (id: string, body: Record<string, unknown>) =>
    req(`/api/coops/${id}`, { method: 'PUT', body: JSON.stringify(body) }, () =>
      localMutations.updateCoop(id, body)
    ),
  addCoopTodo: (coopId: string, body: Record<string, unknown>) =>
    req(`/api/coops/${coopId}/checklist`, { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.addCoopTodo(coopId, body)
    ),
  toggleCoopTodo: (coopId: string, todoId: string, completed: boolean) =>
    req(
      `/api/coops/${coopId}/checklist/${todoId}`,
      { method: 'PATCH', body: JSON.stringify({ completed }) },
      () => localMutations.toggleCoopTodo(coopId, todoId, completed)
    ),
  deleteCoopTodo: (coopId: string, todoId: string) =>
    req(`/api/coops/${coopId}/checklist/${todoId}`, { method: 'DELETE' }, () =>
      localMutations.deleteCoopTodo(coopId, todoId)
    ),
  resetCoopChecklist: (coopId: string) =>
    req(`/api/coops/${coopId}/reset-checklist`, { method: 'POST' }, () =>
      localMutations.resetCoopChecklist(coopId)
    ),

  // Flocks
  createFlock: (body: Record<string, unknown>) =>
    req('/api/flocks', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createFlock(body)
    ),
  updateFlock: (id: string, body: Record<string, unknown>) =>
    req(`/api/flocks/${id}`, { method: 'PUT', body: JSON.stringify(body) }, () =>
      localMutations.updateFlock(id, body)
    ),

  // Growth logs
  createGrowthLog: (body: Record<string, unknown>) =>
    req('/api/growth-logs', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createGrowthLog(body)
    ),

  // Health events
  createHealthEvent: (body: Record<string, unknown>) =>
    req('/api/health-events', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createHealthEvent(body)
    ),
  updateHealthEvent: (id: string, body: Record<string, unknown>) =>
    req(`/api/health-events/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, () =>
      localMutations.updateHealthEvent(id, body)
    ),

  // Inventory & Purchases
  createInventoryItem: (body: Record<string, unknown>) =>
    req('/api/inventory', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createInventoryItem(body)
    ),
  updateInventoryItem: (id: string, body: Record<string, unknown>) =>
    req(`/api/inventory/${id}`, { method: 'PUT', body: JSON.stringify(body) }, () =>
      localMutations.updateInventoryItem(id, body)
    ),
  createPurchase: (body: Record<string, unknown>) =>
    req('/api/purchases', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createPurchase(body)
    ),

  // Clients
  createClient: (body: Record<string, unknown>) =>
    req('/api/clients', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createClient(body)
    ),
  updateClient: (id: string, body: Record<string, unknown>) =>
    req(`/api/clients/${id}`, { method: 'PUT', body: JSON.stringify(body) }, () =>
      localMutations.updateClient(id, body)
    ),

  // Sales
  createSale: (body: Record<string, unknown>) =>
    req('/api/sales', { method: 'POST', body: JSON.stringify(body) }, () =>
      localMutations.createSale(body)
    ),
  updateSalePayment: (id: string, paidAmount: number) =>
    req(`/api/sales/${id}/payment`, { method: 'PATCH', body: JSON.stringify({ paidAmount }) }, () =>
      localMutations.updateSalePayment(id, paidAmount)
    ),
};
