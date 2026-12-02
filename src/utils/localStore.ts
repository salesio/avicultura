import type { AppState, Coop, Flock, GrowthLog, HealthEvent, InventoryItem, Purchase, Client, Sale } from '../types';

const STORAGE_KEY = 'avigestao_state_v3';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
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

export function createSeedState(): AppState {
  const coop1Id = 'coop-1';
  const coop2Id = 'coop-2';
  const flock1Id = 'flock-1';
  const flock2Id = 'flock-2';
  const client1Id = 'cli-1';
  const client2Id = 'cli-2';
  const client3Id = 'cli-3';

  return {
    settings: { farmName: 'Granja Boa Esperança', ownerName: 'Avicultor', currency: 'MT' },
    coops: [
      {
        id: coop1Id,
        name: 'Capoeira 1 — Principal',
        capacity: 1000,
        status: 'ocupada',
        beddingType: 'casca_arroz',
        beddingNotes: 'Casca de arroz seca, camada de 10 cm',
        lastFumigationDate: daysAgo(32),
        checklist: DEFAULT_COOP_CHECKLIST().map((item) => ({ ...item, completed: true, completedAt: daysAgo(31) })),
      },
      {
        id: coop2Id,
        name: 'Capoeira 2 — Expansão',
        capacity: 600,
        status: 'preparacao',
        beddingType: 'serradura',
        beddingNotes: 'Serradura de madeira (pinho) sem pó fino',
        lastFumigationDate: daysAgo(3),
        checklist: DEFAULT_COOP_CHECKLIST().map((item, idx) => ({
          ...item,
          completed: idx < 5,
          completedAt: idx < 5 ? daysAgo(2) : null,
        })),
      },
    ],
    flocks: [
      {
        id: flock1Id,
        code: 'LOTE-2026-01',
        coopId: coop1Id,
        lineage: 'Cobb 500',
        entryDate: daysAgo(24),
        initialCount: 800,
        currentCount: 782,
        chickUnitCost: 55,
        targetSlaughterDays: 38,
        targetWeightGrams: 2200,
        status: 'ativo',
        closedDate: null,
        notes: 'Lote saudável, boa uniformidade na primeira semana.',
      },
      {
        id: flock2Id,
        code: 'LOTE-2025-12',
        coopId: coop2Id,
        lineage: 'Ross 308',
        entryDate: daysAgo(75),
        initialCount: 500,
        currentCount: 0,
        chickUnitCost: 52,
        targetSlaughterDays: 38,
        targetWeightGrams: 2150,
        status: 'encerrado',
        closedDate: daysAgo(36),
        notes: 'Ciclo encerrado com excelente conversão alimentar.',
      },
    ],
    growthLogs: [
      { id: 'gl-1', flockId: flock1Id, date: daysAgo(24), dayOfLife: 1, mortality: 3, mortalityCause: 'Transporte/fraqueza', avgWeightGrams: 44, feedType: 'A1', feedKg: 12, waterLiters: 25, notes: 'Chegada e hidratação com vitaminas' },
      { id: 'gl-2', flockId: flock1Id, date: daysAgo(18), dayOfLife: 7, mortality: 5, mortalityCause: 'Refugo inicial', avgWeightGrams: 185, feedType: 'A1', feedKg: 26, waterLiters: 55, notes: 'Peso semanal dentro da meta' },
      { id: 'gl-3', flockId: flock1Id, date: daysAgo(11), dayOfLife: 14, mortality: 4, mortalityCause: 'Ascite', avgWeightGrams: 470, feedType: 'A1', feedKg: 48, waterLiters: 95, notes: 'Transição gradual prevista para dia 18' },
      { id: 'gl-4', flockId: flock1Id, date: daysAgo(4), dayOfLife: 21, mortality: 4, mortalityCause: 'Morte súbita', avgWeightGrams: 930, feedType: 'A2', feedKg: 78, waterLiters: 155, notes: 'Já em Ração A2 crescimento' },
      { id: 'gl-5', flockId: flock1Id, date: daysAgo(1), dayOfLife: 24, mortality: 2, mortalityCause: 'Calor', avgWeightGrams: 1180, feedType: 'A2', feedKg: 92, waterLiters: 185, notes: 'Ventilação reforçada à tarde' },
      { id: 'gl-6', flockId: flock2Id, date: daysAgo(37), dayOfLife: 38, mortality: 14, mortalityCause: 'Acumulado ciclo', avgWeightGrams: 2240, feedType: 'A2', feedKg: 1650, waterLiters: 3200, notes: 'Resumo final do lote anterior' },
    ],
    healthEvents: [
      { id: 'he-1', flockId: flock1Id, type: 'vitamina', name: 'Complexo Vitamínico + Eletrólitos (Recepção)', scheduledDate: daysAgo(24), scheduledDay: 1, appliedDate: daysAgo(24), status: 'aplicada', dosage: '1g / 2L água', cost: 450, notes: 'Primeiras 48h' },
      { id: 'he-2', flockId: flock1Id, type: 'vacina', name: 'Vacina Newcastle + Bronquite (HB1)', scheduledDate: daysAgo(18), scheduledDay: 7, appliedDate: daysAgo(18), status: 'aplicada', dosage: '1 gota ocular/ave', cost: 900, notes: 'Aplicada de manhã cedo' },
      { id: 'he-3', flockId: flock1Id, type: 'vacina', name: 'Vacina Gumboro (IBD)', scheduledDate: daysAgo(11), scheduledDay: 14, appliedDate: daysAgo(11), status: 'aplicada', dosage: 'Água de bebida', cost: 950, notes: 'Jejum hídrico de 2h antes' },
      { id: 'he-4', flockId: flock1Id, type: 'vacina', name: 'Reforço Newcastle (La Sota)', scheduledDate: daysAgo(4), scheduledDay: 21, appliedDate: daysAgo(4), status: 'aplicada', dosage: 'Água de bebida', cost: 900, notes: '' },
      { id: 'he-5', flockId: flock1Id, type: 'vitamina', name: 'Vitamina C + Anti-stress Térmico', scheduledDate: daysFromNow(1), scheduledDay: 26, appliedDate: null, status: 'pendente', dosage: '0.5g / L água', cost: 500, notes: 'Prevenção de stress na engorda' },
    ],
    inventory: [
      { id: 'inv-1', name: 'Ração A1 (Saco 50kg)', category: 'racao_a1', unit: 'sacos (50kg)', quantity: 2, minStock: 2, unitCost: 2100, supplier: 'AgroRações Centro', updatedAt: daysAgo(2) },
      { id: 'inv-2', name: 'Ração A2 (Saco 50kg)', category: 'racao_a2', unit: 'sacos (50kg)', quantity: 3, minStock: 2, unitCost: 1950, supplier: 'AgroRações Centro', updatedAt: daysAgo(1) },
      { id: 'inv-3', name: 'Vacinas (Newcastle + Gumboro)', category: 'vacina', unit: 'unidades', quantity: 2, minStock: 2, unitCost: 900, supplier: 'VetSul', updatedAt: daysAgo(10) },
      { id: 'inv-4', name: 'Vitaminas (Complexo AD3E + C)', category: 'vitamina', unit: 'unidades', quantity: 2, minStock: 2, unitCost: 450, supplier: 'VetSul', updatedAt: daysAgo(5) },
      { id: 'inv-5', name: 'Serradura de Madeira (Sacos)', category: 'cama', unit: 'sacos', quantity: 5, minStock: 5, unitCost: 100, supplier: 'Serraria Norte', updatedAt: daysAgo(3) },
      { id: 'inv-6', name: 'Casca de Arroz (Sacos)', category: 'cama', unit: 'sacos', quantity: 5, minStock: 5, unitCost: 120, supplier: 'Moageira Local', updatedAt: daysAgo(12) },
      { id: 'inv-7', name: 'Carvão (Dias sem Energia)', category: 'carvao', unit: 'sacos', quantity: 3, minStock: 2, unitCost: 350, supplier: 'Mercado Local', updatedAt: daysAgo(4) },
      { id: 'inv-8', name: 'Energia (Credelec / Lote)', category: 'energia', unit: 'lotes', quantity: 1, minStock: 1, unitCost: 1000, supplier: 'EDM', updatedAt: daysAgo(24) },
      { id: 'inv-9', name: 'Ajudante (Adicional Salário)', category: 'mao_de_obra', unit: 'lotes', quantity: 1, minStock: 1, unitCost: 1000, supplier: 'Equipa Interna', updatedAt: daysAgo(24) },
    ],
    purchases: [
      { id: 'pur-1', date: daysAgo(25), inventoryId: 'inv-1', itemName: 'Ração A1 (Saco 50kg)', category: 'racao_a1', quantity: 2, unit: 'sacos (50kg)', unitCost: 2100, totalCost: 4200, supplier: 'AgroRações Centro', flockId: flock1Id, notes: '2 sacos de 50kg (100 kg) — arranque' },
      { id: 'pur-2', date: daysAgo(10), inventoryId: 'inv-2', itemName: 'Ração A2 (Saco 50kg)', category: 'racao_a2', quantity: 3, unit: 'sacos (50kg)', unitCost: 1950, totalCost: 5850, supplier: 'AgroRações Centro', flockId: flock1Id, notes: '3 sacos de 50kg (150 kg) — crescimento' },
      { id: 'pur-3', date: daysAgo(25), inventoryId: 'inv-5', itemName: 'Serradura de Madeira (Sacos)', category: 'cama', quantity: 5, unit: 'sacos', unitCost: 100, totalCost: 500, supplier: 'Serraria Norte', flockId: flock1Id, notes: 'Mínimo 5 sacos por lote' },
      { id: 'pur-4', date: daysAgo(24), inventoryId: 'inv-3', itemName: 'Vacinas (Unidades)', category: 'vacina', quantity: 2, unit: 'unidades', unitCost: 900, totalCost: 1800, supplier: 'VetSul', flockId: flock1Id, notes: '2 unidades por lote' },
      { id: 'pur-5', date: daysAgo(24), inventoryId: 'inv-4', itemName: 'Vitaminas (Unidades)', category: 'vitamina', quantity: 2, unit: 'unidades', unitCost: 450, totalCost: 900, supplier: 'VetSul', flockId: flock1Id, notes: '2 unidades por lote' },
      { id: 'pur-6', date: daysAgo(24), inventoryId: 'inv-8', itemName: 'Energia (Credelec)', category: 'energia', quantity: 1, unit: 'lotes', unitCost: 1000, totalCost: 1000, supplier: 'EDM', flockId: flock1Id, notes: '1.000 MT por lote' },
      { id: 'pur-10', date: daysAgo(24), inventoryId: 'inv-9', itemName: 'Ajudante (Cuidado das Aves)', category: 'mao_de_obra', quantity: 1, unit: 'lotes', unitCost: 1000, totalCost: 1000, supplier: 'Equipa Interna', flockId: flock1Id, notes: 'Adicional de 1.000 MT ao salário' },
      { id: 'pur-7', date: daysAgo(20), inventoryId: 'inv-7', itemName: 'Carvão (Aquecimento)', category: 'carvao', quantity: 3, unit: 'sacos', unitCost: 350, totalCost: 1050, supplier: 'Mercado Local', flockId: flock1Id, notes: 'Reserva para dias sem energia' },
      { id: 'pur-8', date: daysAgo(24), inventoryId: null, itemName: 'Pintos de 1 Dia (Cobb 500)', category: 'pintos', quantity: 800, unit: 'unidades', unitCost: 55, totalCost: 44000, supplier: 'Incubadora Nacional', flockId: flock1Id, notes: 'Lote 2026-01' },
      { id: 'pur-9', date: daysAgo(75), inventoryId: null, itemName: 'Pintos de 1 Dia (Ross 308)', category: 'pintos', quantity: 500, unit: 'unidades', unitCost: 52, totalCost: 26000, supplier: 'Incubadora Nacional', flockId: flock2Id, notes: 'Lote anterior' },
    ],
    clients: [
      { id: client1Id, name: 'Talho Central & Grelha', type: 'fixo', phone: '+258 84 321 4500', email: 'compras@talhocentral.co', address: 'Av. Eduardo Mondlane, 140', nif: '400129384', creditLimit: 50000, notes: 'Compra semanal de 150 a 200 aves abatidas', createdAt: daysAgo(120) },
      { id: client2Id, name: 'Restaurante Sabor da Terra', type: 'fixo', phone: '+258 82 555 0192', email: 'gerencia@sabordaterra.co', address: 'Bairro Polana, Rua 4', nif: '400882110', creditLimit: 25000, notes: 'Prefere frangos de 1.8kg a 2.0kg', createdAt: daysAgo(90) },
      { id: client3Id, name: 'Maria João (Revendedora)', type: 'novo', phone: '+258 86 774 2211', email: '', address: 'Mercado Municipal', nif: '', creditLimit: 0, notes: 'Primeira compra à vista', createdAt: daysAgo(37) },
    ],
    sales: [
      { id: 'sal-1', date: daysAgo(38), flockId: flock2Id, clientId: client1Id, clientName: 'Talho Central & Grelha', saleType: 'ave_abatida', quantityBirds: 250, totalWeightKg: 485, unitPrice: 220, priceBasis: 'por_kg', totalAmount: 106700, paidAmount: 106700, paymentStatus: 'pago', paymentMethod: 'Transferência', notes: 'Entrega refrigerada' },
      { id: 'sal-2', date: daysAgo(37), flockId: flock2Id, clientId: client2Id, clientName: 'Restaurante Sabor da Terra', saleType: 'ave_abatida', quantityBirds: 150, totalWeightKg: 285, unitPrice: 225, priceBasis: 'por_kg', totalAmount: 64125, paidAmount: 64125, paymentStatus: 'pago', paymentMethod: 'Dinheiro', notes: '' },
      { id: 'sal-3', date: daysAgo(36), flockId: flock2Id, clientId: client3Id, clientName: 'Maria João (Revendedora)', saleType: 'ave_viva', quantityBirds: 86, totalWeightKg: 189, unitPrice: 380, priceBasis: 'por_ave', totalAmount: 32680, paidAmount: 32680, paymentStatus: 'pago', paymentMethod: 'M-Pesa', notes: 'Fecho do lote' },
    ],
  };
}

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
  reset(withSeed: boolean): AppState {
    const data: AppState = withSeed
      ? createSeedState()
      : {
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
    return writeLocalState(data);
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
