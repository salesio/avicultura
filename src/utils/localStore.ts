import type { AppState, Coop, Flock, GrowthLog, HealthEvent, InventoryItem, Purchase, Client, Sale } from '../types';

const STORAGE_KEY = 'avigestao_state_v4';
if (typeof window !== 'undefined') {
  ['avigestao_state_v1', 'avigestao_state_v2', 'avigestao_state_v3'].forEach((k) =>
    localStorage.removeItem(k)
  );
}

const DEFAULT_COOP_CHECKLIST = () => [
  { id: crypto.randomUUID(), title: 'Remoção total da cama anterior e resíduos', category: 'limpeza' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Lavagem com água sob pressão e detergente neutro', category: 'limpeza' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Desinfecção de paredes, cortinas, teto e piso', category: 'limpeza' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Fumigação da capoeira (vedar cortinas 24h)', category: 'fumigacao' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Cumprimento do vazio sanitário (7 a 14 dias)', category: 'sanitario' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Distribuição da cama (serradura de madeira ou casca de arroz, 8–10 cm)', category: 'cama' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Desinfecção e montagem de bebedouros e comedouros', category: 'equipamento' as const, completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Teste de aquecimento / campânulas 24h antes da entrada', category: 'equipamento' as const, completed: false, completedAt: null, notes: '' },
];

export function createEmptyState(): AppState {
  return {
    settings: { farmName: 'Minha Granja', ownerName: 'Avicultor', currency: 'MT' },
    coops: [],
    flocks: [],
    growthLogs: [],
    healthEvents: [],
    inventory: [],
    purchases: [],
    clients: [],
    sales: [],
  };
}

export function readLocalState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const empty = createEmptyState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    return empty;
  }
  return JSON.parse(raw) as AppState;
}

let onWriteHook: ((state: AppState) => void) | null = null;

export function registerStateWriteHook(hook: ((state: AppState) => void) | null): void {
  onWriteHook = hook;
}

export function writeLocalState(state: AppState, notifyHook = true): AppState {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (notifyHook && onWriteHook) {
    onWriteHook(state);
  }
  return state;
}

export const localMutations = {
  reset(_withSeed?: boolean): AppState {
    return writeLocalState(createEmptyState());
  },
  updateSettings(patch: Partial<AppState['settings']>) {
    const db = readLocalState();
    db.settings = { ...db.settings, ...patch };
    writeLocalState(db);
    return db.settings;
  },
  createCoop(body: Record<string, unknown>): Coop {
    const db = readLocalState();
    const coop: Coop = {
      id: crypto.randomUUID(),
      name: String(body.name || 'Nova Capoeira'),
      capacity: Number(body.capacity) || 500,
      status: (body.status as Coop['status']) || 'preparacao',
      beddingType: (body.beddingType as Coop['beddingType']) || null,
      beddingNotes: String(body.beddingNotes || ''),
      lastFumigationDate: (body.lastFumigationDate as string) || null,
      checklist: DEFAULT_COOP_CHECKLIST(),
    };
    db.coops.push(coop);
    writeLocalState(db);
    return coop;
  },
  updateCoop(id: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const idx = db.coops.findIndex((c) => c.id === id);
    if (idx !== -1) db.coops[idx] = { ...db.coops[idx], ...body, id } as Coop;
    writeLocalState(db);
    return db.coops[idx];
  },
  addCoopTodo(coopId: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const coop = db.coops.find((c) => c.id === coopId);
    if (coop) {
      coop.checklist.push({
        id: crypto.randomUUID(),
        title: String(body.title || ''),
        category: (body.category as Coop['checklist'][0]['category']) || 'limpeza',
        completed: false,
        scheduledDate: (body.scheduledDate as string) || null,
        completedAt: null,
        notes: String(body.notes || ''),
      });
      writeLocalState(db);
    }
    return coop;
  },
  toggleCoopTodo(coopId: string, todoId: string, completed: boolean) {
    const db = readLocalState();
    const coop = db.coops.find((c) => c.id === coopId);
    const todo = coop?.checklist.find((t) => t.id === todoId);
    if (coop && todo) {
      todo.completed = completed;
      todo.completedAt = completed ? new Date().toISOString().slice(0, 10) : null;
      if (todo.category === 'fumigacao' && completed) coop.lastFumigationDate = todo.completedAt;
      writeLocalState(db);
    }
    return coop;
  },
  deleteCoopTodo(coopId: string, todoId: string) {
    const db = readLocalState();
    const coop = db.coops.find((c) => c.id === coopId);
    if (coop) {
      coop.checklist = coop.checklist.filter((t) => t.id !== todoId);
      writeLocalState(db);
    }
    return coop;
  },
  resetCoopChecklist(coopId: string) {
    const db = readLocalState();
    const coop = db.coops.find((c) => c.id === coopId);
    if (coop) {
      coop.status = 'preparacao';
      coop.checklist = DEFAULT_COOP_CHECKLIST();
      writeLocalState(db);
    }
    return coop;
  },
  createFlock(body: Record<string, unknown>): Flock {
    const db = readLocalState();
    const initialCount = Number(body.initialCount) || 0;
    const chickUnitCost = Number(body.chickUnitCost) || 0;
    const flock: Flock = {
      id: crypto.randomUUID(),
      code: String(body.code || `LOTE-${new Date().getFullYear()}-${String(db.flocks.length + 1).padStart(2, '0')}`),
      coopId: String(body.coopId || ''),
      lineage: String(body.lineage || 'Cobb 500'),
      entryDate: String(body.entryDate || new Date().toISOString().slice(0, 10)),
      initialCount,
      currentCount: initialCount,
      chickUnitCost,
      targetSlaughterDays: Number(body.targetSlaughterDays) || 38,
      targetWeightGrams: Number(body.targetWeightGrams) || 2200,
      status: 'ativo',
      closedDate: null,
      notes: String(body.notes || ''),
    };
    db.flocks.push(flock);
    const coop = db.coops.find((c) => c.id === flock.coopId);
    if (coop) coop.status = 'ocupada';
    if (initialCount > 0 && chickUnitCost > 0) {
      db.purchases.push({
        id: crypto.randomUUID(),
        date: flock.entryDate,
        inventoryId: null,
        itemName: `Pintos de 1 Dia (${flock.lineage})`,
        category: 'pintos',
        quantity: initialCount,
        unit: 'unidades',
        unitCost: chickUnitCost,
        totalCost: initialCount * chickUnitCost,
        supplier: String(body.supplier || 'Incubadora'),
        flockId: flock.id,
        notes: `Entrada automática do ${flock.code}`,
      });
    }
    writeLocalState(db);
    return flock;
  },
  updateFlock(id: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const idx = db.flocks.findIndex((f) => f.id === id);
    if (idx !== -1) {
      db.flocks[idx] = { ...db.flocks[idx], ...body, id } as Flock;
      if (db.flocks[idx].status === 'encerrado') {
        const coop = db.coops.find((c) => c.id === db.flocks[idx].coopId);
        if (coop) coop.status = 'livre';
      }
      writeLocalState(db);
    }
    return db.flocks[idx];
  },
  createGrowthLog(body: Record<string, unknown>): GrowthLog {
    const db = readLocalState();
    const flock = db.flocks.find((f) => f.id === body.flockId);
    const date = String(body.date || new Date().toISOString().slice(0, 10));
    const diffDays = flock
      ? Math.max(1, Math.round((new Date(date).getTime() - new Date(flock.entryDate).getTime()) / 86400000) + 1)
      : 1;
    const mortality = Number(body.mortality) || 0;
    const feedKg = Number(body.feedKg) || 0;
    const feedType = (body.feedType as 'A1' | 'A2') || 'A1';
    const log: GrowthLog = {
      id: crypto.randomUUID(),
      flockId: String(body.flockId),
      date,
      dayOfLife: Number(body.dayOfLife) || diffDays,
      mortality,
      mortalityCause: String(body.mortalityCause || ''),
      avgWeightGrams: Number(body.avgWeightGrams) || 0,
      feedType,
      feedKg,
      waterLiters: Number(body.waterLiters) || 0,
      notes: String(body.notes || ''),
    };
    db.growthLogs.push(log);
    if (flock && mortality > 0) flock.currentCount = Math.max(0, flock.currentCount - mortality);
    if (feedKg > 0) {
      const inv = db.inventory.find((i) => i.category === (feedType === 'A1' ? 'racao_a1' : 'racao_a2'));
      if (inv) {
        const deductQty = inv.unit.includes('50kg') ? feedKg / 50 : feedKg;
        inv.quantity = Math.max(0, Number((inv.quantity - deductQty).toFixed(2)));
      }
    }
    writeLocalState(db);
    return log;
  },
  createHealthEvent(body: Record<string, unknown>): HealthEvent {
    const db = readLocalState();
    const ev: HealthEvent = {
      id: crypto.randomUUID(),
      flockId: String(body.flockId),
      type: (body.type as 'vacina' | 'vitamina') || 'vacina',
      name: String(body.name || ''),
      scheduledDate: String(body.scheduledDate || new Date().toISOString().slice(0, 10)),
      scheduledDay: Number(body.scheduledDay) || 1,
      appliedDate: body.status === 'aplicada' ? new Date().toISOString().slice(0, 10) : null,
      status: (body.status as 'pendente' | 'aplicada') || 'pendente',
      dosage: String(body.dosage || ''),
      cost: Number(body.cost) || 0,
      notes: String(body.notes || ''),
    };
    db.healthEvents.push(ev);
    writeLocalState(db);
    return ev;
  },
  updateHealthEvent(id: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const idx = db.healthEvents.findIndex((h) => h.id === id);
    if (idx !== -1) {
      const updated = { ...db.healthEvents[idx], ...body } as HealthEvent;
      if (body.status === 'aplicada' && !updated.appliedDate) updated.appliedDate = new Date().toISOString().slice(0, 10);
      db.healthEvents[idx] = updated;
      writeLocalState(db);
    }
    return db.healthEvents[idx];
  },
  createInventoryItem(body: Record<string, unknown>): InventoryItem {
    const db = readLocalState();
    const item: InventoryItem = {
      id: crypto.randomUUID(),
      name: String(body.name || ''),
      category: (body.category as InventoryItem['category']) || 'outro',
      unit: String(body.unit || 'unidades'),
      quantity: Number(body.quantity) || 0,
      minStock: Number(body.minStock) || 0,
      unitCost: Number(body.unitCost) || 0,
      supplier: String(body.supplier || ''),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    db.inventory.push(item);
    writeLocalState(db);
    return item;
  },
  updateInventoryItem(id: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const idx = db.inventory.findIndex((i) => i.id === id);
    if (idx !== -1) {
      db.inventory[idx] = { ...db.inventory[idx], ...body, id } as InventoryItem;
      writeLocalState(db);
    }
    return db.inventory[idx];
  },
  createPurchase(body: Record<string, unknown>): Purchase {
    const db = readLocalState();
    const quantity = Number(body.quantity) || 0;
    const unitCost = Number(body.unitCost) || 0;
    const totalCost = body.totalCost !== undefined ? Number(body.totalCost) : quantity * unitCost;
    const date = String(body.date || new Date().toISOString().slice(0, 10));
    let inventoryId = (body.inventoryId as string) || null;
    let itemName = String(body.itemName || 'Insumo');
    let category = (body.category as Purchase['category']) || 'outro';
    let unit = String(body.unit || 'unidades');

    if (inventoryId) {
      const inv = db.inventory.find((i) => i.id === inventoryId);
      if (inv) {
        inv.quantity = Number((inv.quantity + quantity).toFixed(2));
        if (unitCost > 0) inv.unitCost = unitCost;
        inv.updatedAt = date;
        itemName = inv.name;
        category = inv.category;
        unit = inv.unit;
      }
    } else if (body.addToInventory) {
      const newInv: InventoryItem = {
        id: crypto.randomUUID(),
        name: itemName,
        category,
        unit,
        quantity,
        minStock: Number(body.minStock) || 0,
        unitCost,
        supplier: String(body.supplier || ''),
        updatedAt: date,
      };
      db.inventory.push(newInv);
      inventoryId = newInv.id;
    }

    const purchase: Purchase = {
      id: crypto.randomUUID(),
      date,
      inventoryId,
      itemName,
      category,
      quantity,
      unit,
      unitCost,
      totalCost,
      supplier: String(body.supplier || ''),
      flockId: (body.flockId as string) || null,
      notes: String(body.notes || ''),
    };
    db.purchases.push(purchase);
    writeLocalState(db);
    return purchase;
  },
  createClient(body: Record<string, unknown>): Client {
    const db = readLocalState();
    const client: Client = {
      id: crypto.randomUUID(),
      name: String(body.name || ''),
      type: (body.type as 'fixo' | 'novo') || 'novo',
      phone: String(body.phone || ''),
      email: String(body.email || ''),
      address: String(body.address || ''),
      nif: String(body.nif || ''),
      creditLimit: Number(body.creditLimit) || 0,
      notes: String(body.notes || ''),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.clients.push(client);
    writeLocalState(db);
    return client;
  },
  updateClient(id: string, body: Record<string, unknown>) {
    const db = readLocalState();
    const idx = db.clients.findIndex((c) => c.id === id);
    if (idx !== -1) {
      db.clients[idx] = { ...db.clients[idx], ...body, id } as Client;
      writeLocalState(db);
    }
    return db.clients[idx];
  },
  createSale(body: Record<string, unknown>): Sale {
    const db = readLocalState();
    const flock = db.flocks.find((f) => f.id === body.flockId);
    let clientId = (body.clientId as string) || null;
    let clientName = String(body.clientName || 'Cliente Balcão');
    if (!clientId && body.newClientName) {
      const cli = localMutations.createClient({
        name: body.newClientName,
        type: 'novo',
        phone: body.newClientPhone || '',
      });
      clientId = cli.id;
      clientName = cli.name;
    } else if (clientId) {
      const cli = db.clients.find((c) => c.id === clientId);
      if (cli) clientName = cli.name;
    }
    const quantityBirds = Number(body.quantityBirds) || 0;
    const totalWeightKg = Number(body.totalWeightKg) || 0;
    const unitPrice = Number(body.unitPrice) || 0;
    const priceBasis = (body.priceBasis as 'por_ave' | 'por_kg') || 'por_ave';
    const totalAmount =
      body.totalAmount !== undefined
        ? Number(body.totalAmount)
        : priceBasis === 'por_kg'
          ? totalWeightKg * unitPrice
          : quantityBirds * unitPrice;
    const paidAmount = body.paidAmount !== undefined ? Number(body.paidAmount) : totalAmount;
    const paymentStatus = paidAmount >= totalAmount ? 'pago' : paidAmount > 0 ? 'parcial' : 'pendente';

    const sale: Sale = {
      id: crypto.randomUUID(),
      date: String(body.date || new Date().toISOString().slice(0, 10)),
      flockId: String(body.flockId),
      clientId,
      clientName,
      saleType: (body.saleType as 'ave_viva' | 'ave_abatida') || 'ave_viva',
      quantityBirds,
      totalWeightKg,
      unitPrice,
      priceBasis,
      totalAmount,
      paidAmount,
      paymentStatus,
      paymentMethod: String(body.paymentMethod || 'Dinheiro'),
      notes: String(body.notes || ''),
    };
    db.sales.push(sale);
    if (flock) {
      flock.currentCount = Math.max(0, flock.currentCount - quantityBirds);
      if (flock.currentCount === 0 && body.closeFlockIfZero) {
        flock.status = 'encerrado';
        flock.closedDate = sale.date;
        const coop = db.coops.find((c) => c.id === flock.coopId);
        if (coop) coop.status = 'livre';
      }
    }
    writeLocalState(db);
    return sale;
  },
  updateSalePayment(id: string, paidAmount: number) {
    const db = readLocalState();
    const sale = db.sales.find((s) => s.id === id);
    if (sale) {
      sale.paidAmount = Math.min(sale.totalAmount, Math.max(0, paidAmount));
      sale.paymentStatus =
        sale.paidAmount >= sale.totalAmount ? 'pago' : sale.paidAmount > 0 ? 'parcial' : 'pendente';
      writeLocalState(db);
    }
    return sale;
  },
};
