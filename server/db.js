import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'avicultura.json');

export const DEFAULT_COOP_CHECKLIST = () => [
  { id: crypto.randomUUID(), title: 'Remoção total da cama anterior e resíduos', category: 'limpeza', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Lavagem com água sob pressão e detergente neutro', category: 'limpeza', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Desinfecção de paredes, cortinas, teto e piso', category: 'limpeza', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Fumigação da capoeira (vedar cortinas 24h)', category: 'fumigacao', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Cumprimento do vazio sanitário (7 a 14 dias)', category: 'sanitario', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Distribuição da cama (serradura de madeira ou casca de arroz, 8–10 cm)', category: 'cama', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Desinfecção e montagem de bebedouros e comedouros', category: 'equipamento', completed: false, completedAt: null, notes: '' },
  { id: crypto.randomUUID(), title: 'Teste de aquecimento / campânulas 24h antes da entrada', category: 'equipamento', completed: false, completedAt: null, notes: '' },
];

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function createSeedData() {
  const coop1Id = 'coop-1';
  const coop2Id = 'coop-2';
  const flock1Id = 'flock-1';
  const flock2Id = 'flock-2';
  const client1Id = 'cli-1';
  const client2Id = 'cli-2';
  const client3Id = 'cli-3';

  return {
    settings: {
      farmName: 'Granja Boa Esperança',
      ownerName: 'Avicultor',
      currency: 'MT',
    },
    coops: [
      {
        id: coop1Id,
        name: 'Capoeira 1 — Principal',
        capacity: 1000,
        status: 'ocupada',
        beddingType: 'casca_arroz',
        beddingNotes: 'Casca de arroz seca, camada de 10 cm',
        lastFumigationDate: daysAgo(32),
        checklist: DEFAULT_COOP_CHECKLIST().map((item) => ({
          ...item,
          completed: true,
          completedAt: daysAgo(31),
        })),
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
      { id: 'inv-1', name: 'Ração A1 (Inicial / Pré-inicial)', category: 'racao_a1', unit: 'kg', quantity: 350, minStock: 150, unitCost: 42, supplier: 'AgroRações Centro', updatedAt: daysAgo(2) },
      { id: 'inv-2', name: 'Ração A2 (Crescimento / Engorda)', category: 'racao_a2', unit: 'kg', quantity: 900, minStock: 300, unitCost: 39, supplier: 'AgroRações Centro', updatedAt: daysAgo(1) },
      { id: 'inv-3', name: 'Vacina Newcastle + Gumboro', category: 'vacina', unit: 'doses', quantity: 1000, minStock: 500, unitCost: 1.2, supplier: 'VetSul', updatedAt: daysAgo(10) },
      { id: 'inv-4', name: 'Complexo Vitamínico AD3E + C', category: 'vitamina', unit: 'frascos', quantity: 6, minStock: 3, unitCost: 450, supplier: 'VetSul', updatedAt: daysAgo(5) },
      { id: 'inv-5', name: 'Casca de Arroz (Sacos)', category: 'cama', unit: 'unidades', quantity: 40, minStock: 20, unitCost: 120, supplier: 'Moageira Local', updatedAt: daysAgo(12) },
      { id: 'inv-6', name: 'Serradura de Madeira (Sacos)', category: 'cama', unit: 'unidades', quantity: 55, minStock: 20, unitCost: 95, supplier: 'Serraria Norte', updatedAt: daysAgo(3) },
    ],
    purchases: [
      { id: 'pur-1', date: daysAgo(25), inventoryId: 'inv-1', itemName: 'Ração A1 (Inicial)', category: 'racao_a1', quantity: 600, unit: 'kg', unitCost: 42, totalCost: 25200, supplier: 'AgroRações Centro', flockId: flock1Id, notes: '12 sacos de 50kg' },
      { id: 'pur-2', date: daysAgo(10), inventoryId: 'inv-2', itemName: 'Ração A2 (Crescimento)', category: 'racao_a2', quantity: 1200, unit: 'kg', unitCost: 39, totalCost: 46800, supplier: 'AgroRações Centro', flockId: flock1Id, notes: '24 sacos de 50kg' },
      { id: 'pur-3', date: daysAgo(24), inventoryId: null, itemName: 'Pintos de 1 Dia (Cobb 500)', category: 'pintos', quantity: 800, unit: 'unidades', unitCost: 55, totalCost: 44000, supplier: 'Incubadora Nacional', flockId: flock1Id, notes: 'Lote 2026-01' },
      { id: 'pur-4', date: daysAgo(75), inventoryId: null, itemName: 'Pintos de 1 Dia (Ross 308)', category: 'pintos', quantity: 500, unit: 'unidades', unitCost: 52, totalCost: 26000, supplier: 'Incubadora Nacional', flockId: flock2Id, notes: 'Lote anterior' },
      { id: 'pur-5', date: daysAgo(70), inventoryId: 'inv-2', itemName: 'Ração A1 + A2 (Lote 2025-12)', category: 'racao_a2', quantity: 1650, unit: 'kg', unitCost: 38, totalCost: 62700, supplier: 'AgroRações Centro', flockId: flock2Id, notes: 'Consumo total do ciclo' },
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

export function readDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

export function writeDb(data) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  return data;
}

export function resetDb(withSeed = true) {
  const data = withSeed
    ? createSeedData()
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
  return writeDb(data);
}
