export type CurrencyCode = 'MT' | 'Kz' | '€' | 'R$' | '$';

export interface Settings {
  farmName: string;
  ownerName: string;
  currency: CurrencyCode;
}

export type TodoCategory = 'limpeza' | 'fumigacao' | 'cama' | 'equipamento' | 'sanitario';

export interface CoopTodo {
  id: string;
  title: string;
  category: TodoCategory;
  completed: boolean;
  scheduledDate?: string | null;
  completedAt: string | null;
  notes: string;
}

export interface Coop {
  id: string;
  name: string;
  capacity: number;
  status: 'livre' | 'preparacao' | 'ocupada';
  beddingType: 'serradura' | 'casca_arroz' | null;
  beddingNotes: string;
  lastFumigationDate: string | null;
  checklist: CoopTodo[];
}

export interface Flock {
  id: string;
  code: string;
  coopId: string;
  lineage: string;
  entryDate: string;
  initialCount: number;
  currentCount: number;
  chickUnitCost: number;
  targetSlaughterDays: number;
  targetWeightGrams: number;
  status: 'ativo' | 'em_abate' | 'encerrado';
  closedDate: string | null;
  notes: string;
}

export interface GrowthLog {
  id: string;
  flockId: string;
  date: string;
  dayOfLife: number;
  mortality: number;
  mortalityCause: string;
  avgWeightGrams: number;
  feedType: 'A1' | 'A2';
  feedKg: number;
  waterLiters: number;
  notes: string;
}

export interface HealthEvent {
  id: string;
  flockId: string;
  type: 'vacina' | 'vitamina';
  name: string;
  scheduledDate: string;
  scheduledDay: number;
  appliedDate: string | null;
  status: 'pendente' | 'aplicada';
  dosage: string;
  cost: number;
  notes: string;
}

export type InventoryCategory =
  | 'racao_a1'
  | 'racao_a2'
  | 'vacina'
  | 'vitamina'
  | 'cama'
  | 'carvao'
  | 'energia'
  | 'mao_de_obra'
  | 'pintos'
  | 'outro';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  supplier: string;
  updatedAt: string;
}

export interface Purchase {
  id: string;
  date: string;
  inventoryId: string | null;
  itemName: string;
  category: InventoryCategory;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  supplier: string;
  flockId: string | null;
  notes: string;
}

export interface Client {
  id: string;
  name: string;
  type: 'fixo' | 'novo';
  phone: string;
  email: string;
  address: string;
  nif: string;
  creditLimit: number;
  notes: string;
  createdAt: string;
}

export interface Sale {
  id: string;
  date: string;
  flockId: string;
  clientId: string | null;
  clientName: string;
  saleType: 'ave_viva' | 'ave_abatida';
  quantityBirds: number;
  totalWeightKg: number;
  unitPrice: number;
  priceBasis: 'por_ave' | 'por_kg';
  totalAmount: number;
  paidAmount: number;
  paymentStatus: 'pago' | 'parcial' | 'pendente';
  paymentMethod: string;
  notes: string;
}

export interface AppState {
  settings: Settings;
  coops: Coop[];
  flocks: Flock[];
  growthLogs: GrowthLog[];
  healthEvents: HealthEvent[];
  inventory: InventoryItem[];
  purchases: Purchase[];
  clients: Client[];
  sales: Sale[];
}
