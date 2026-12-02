import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDb, writeDb, resetDb, DEFAULT_COOP_CHECKLIST } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3050;

app.use(cors());
app.use(express.json());

// Get entire state
app.get('/api/state', (_req, res) => {
  res.json(readDb());
});

// Update settings
app.put('/api/settings', (req, res) => {
  const db = readDb();
  db.settings = { ...db.settings, ...req.body };
  writeDb(db);
  res.json(db.settings);
});

// Reset / seed database
app.post('/api/reset', (req, res) => {
  const withSeed = req.body?.withSeed !== false;
  const data = resetDb(withSeed);
  res.json(data);
});

// --- COOPS (CAPOEIRAS) ---
app.post('/api/coops', (req, res) => {
  const db = readDb();
  const coop = {
    id: crypto.randomUUID(),
    name: req.body.name || 'Nova Capoeira',
    capacity: Number(req.body.capacity) || 500,
    status: req.body.status || 'preparacao',
    beddingType: req.body.beddingType || null,
    beddingNotes: req.body.beddingNotes || '',
    lastFumigationDate: req.body.lastFumigationDate || null,
    checklist: DEFAULT_COOP_CHECKLIST(),
  };
  db.coops.push(coop);
  writeDb(db);
  res.status(201).json(coop);
});

app.put('/api/coops/:id', (req, res) => {
  const db = readDb();
  const idx = db.coops.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Capoeira não encontrada' });
  db.coops[idx] = { ...db.coops[idx], ...req.body, id: req.params.id };
  writeDb(db);
  res.json(db.coops[idx]);
});

app.post('/api/coops/:id/checklist', (req, res) => {
  const db = readDb();
  const coop = db.coops.find((c) => c.id === req.params.id);
  if (!coop) return res.status(404).json({ error: 'Capoeira não encontrada' });
  const todo = {
    id: crypto.randomUUID(),
    title: req.body.title,
    category: req.body.category || 'limpeza',
    completed: false,
    scheduledDate: req.body.scheduledDate || null,
    completedAt: null,
    notes: req.body.notes || '',
  };
  coop.checklist.push(todo);
  writeDb(db);
  res.status(201).json(coop);
});

app.patch('/api/coops/:id/checklist/:todoId', (req, res) => {
  const db = readDb();
  const coop = db.coops.find((c) => c.id === req.params.id);
  if (!coop) return res.status(404).json({ error: 'Capoeira não encontrada' });
  const todo = coop.checklist.find((t) => t.id === req.params.todoId);
  if (!todo) return res.status(404).json({ error: 'Tarefa não encontrada' });

  if (typeof req.body.completed === 'boolean') {
    todo.completed = req.body.completed;
    todo.completedAt = req.body.completed ? new Date().toISOString().slice(0, 10) : null;
  }
  if (req.body.notes !== undefined) todo.notes = req.body.notes;
  if (req.body.title !== undefined) todo.title = req.body.title;

  // If fumigation item is completed, update lastFumigationDate
  if (todo.category === 'fumigacao' && todo.completed) {
    coop.lastFumigationDate = todo.completedAt;
  }
  writeDb(db);
  res.json(coop);
});

app.delete('/api/coops/:id/checklist/:todoId', (req, res) => {
  const db = readDb();
  const coop = db.coops.find((c) => c.id === req.params.id);
  if (!coop) return res.status(404).json({ error: 'Capoeira não encontrada' });
  coop.checklist = coop.checklist.filter((t) => t.id !== req.params.todoId);
  writeDb(db);
  res.json(coop);
});

app.post('/api/coops/:id/reset-checklist', (req, res) => {
  const db = readDb();
  const coop = db.coops.find((c) => c.id === req.params.id);
  if (!coop) return res.status(404).json({ error: 'Capoeira não encontrada' });
  coop.status = 'preparacao';
  coop.checklist = DEFAULT_COOP_CHECKLIST();
  writeDb(db);
  res.json(coop);
});

// --- FLOCKS (LOTES) ---
app.post('/api/flocks', (req, res) => {
  const db = readDb();
  const initialCount = Number(req.body.initialCount) || 0;
  const chickUnitCost = Number(req.body.chickUnitCost) || 0;
  const flock = {
    id: crypto.randomUUID(),
    code: req.body.code || `LOTE-${new Date().getFullYear()}-${String(db.flocks.length + 1).padStart(2, '0')}`,
    coopId: req.body.coopId,
    lineage: req.body.lineage || 'Cobb 500',
    entryDate: req.body.entryDate || new Date().toISOString().slice(0, 10),
    initialCount,
    currentCount: initialCount,
    chickUnitCost,
    targetSlaughterDays: Number(req.body.targetSlaughterDays) || 38,
    targetWeightGrams: Number(req.body.targetWeightGrams) || 2200,
    status: 'ativo',
    closedDate: null,
    notes: req.body.notes || '',
  };
  db.flocks.push(flock);

  // Mark coop as occupied
  const coop = db.coops.find((c) => c.id === flock.coopId);
  if (coop) coop.status = 'ocupada';

  // Record chick acquisition automatically if cost > 0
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
      supplier: req.body.supplier || 'Incubadora',
      flockId: flock.id,
      notes: `Entrada automática do ${flock.code}`,
    });
  }

  // Create standard starter vaccination & vitamin schedule
  const addDays = (base, d) => {
    const dt = new Date(base);
    dt.setDate(dt.getDate() + d);
    return dt.toISOString().slice(0, 10);
  };
  const defaultHealth = [
    { type: 'vitamina', name: 'Complexo Vitamínico + Eletrólitos (Recepção)', scheduledDay: 1, dosage: '1g / 2L água' },
    { type: 'vacina', name: 'Vacina Newcastle + Bronquite (HB1)', scheduledDay: 7, dosage: '1 gota ocular/ave' },
    { type: 'vacina', name: 'Vacina Gumboro (IBD)', scheduledDay: 14, dosage: 'Água de bebida' },
    { type: 'vacina', name: 'Reforço Newcastle (La Sota)', scheduledDay: 21, dosage: 'Água de bebida' },
  ];
  for (const h of defaultHealth) {
    db.healthEvents.push({
      id: crypto.randomUUID(),
      flockId: flock.id,
      type: h.type,
      name: h.name,
      scheduledDate: addDays(flock.entryDate, h.scheduledDay - 1),
      scheduledDay: h.scheduledDay,
      appliedDate: null,
      status: 'pendente',
      dosage: h.dosage,
      cost: 0,
      notes: '',
    });
  }

  writeDb(db);
  res.status(201).json(flock);
});

app.put('/api/flocks/:id', (req, res) => {
  const db = readDb();
  const idx = db.flocks.findIndex((f) => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Lote não encontrado' });
  db.flocks[idx] = { ...db.flocks[idx], ...req.body, id: req.params.id };

  if (db.flocks[idx].status === 'encerrado') {
    const coop = db.coops.find((c) => c.id === db.flocks[idx].coopId);
    if (coop) coop.status = 'livre';
  }
  writeDb(db);
  res.json(db.flocks[idx]);
});

// --- GROWTH LOGS (CRESCIMENTO & MANEIO) ---
app.post('/api/growth-logs', (req, res) => {
  const db = readDb();
  const flock = db.flocks.find((f) => f.id === req.body.flockId);
  if (!flock) return res.status(404).json({ error: 'Lote não encontrado' });

  const date = req.body.date || new Date().toISOString().slice(0, 10);
  const diffDays = Math.max(
    1,
    Math.round((new Date(date).getTime() - new Date(flock.entryDate).getTime()) / 86400000) + 1
  );

  const mortality = Number(req.body.mortality) || 0;
  const feedKg = Number(req.body.feedKg) || 0;
  const feedType = req.body.feedType || 'A1';

  const log = {
    id: crypto.randomUUID(),
    flockId: flock.id,
    date,
    dayOfLife: Number(req.body.dayOfLife) || diffDays,
    mortality,
    mortalityCause: req.body.mortalityCause || '',
    avgWeightGrams: Number(req.body.avgWeightGrams) || 0,
    feedType,
    feedKg,
    waterLiters: Number(req.body.waterLiters) || 0,
    notes: req.body.notes || '',
  };
  db.growthLogs.push(log);

  // Update flock currentCount
  if (mortality > 0) {
    flock.currentCount = Math.max(0, flock.currentCount - mortality);
  }

  // Deduct feed from inventory if matching category exists
  if (feedKg > 0 && req.body.deductInventory !== false) {
    const cat = feedType === 'A1' ? 'racao_a1' : 'racao_a2';
    const invItem = db.inventory.find((i) => i.category === cat);
    if (invItem) {
      const deductQty = invItem.unit.includes('50kg') ? feedKg / 50 : feedKg;
      invItem.quantity = Math.max(0, Number((invItem.quantity - deductQty).toFixed(2)));
      invItem.updatedAt = date;
    }
  }

  writeDb(db);
  res.status(201).json(log);
});

// --- HEALTH EVENTS (VACINAS & VITAMINAS) ---
app.post('/api/health-events', (req, res) => {
  const db = readDb();
  const ev = {
    id: crypto.randomUUID(),
    flockId: req.body.flockId,
    type: req.body.type || 'vacina',
    name: req.body.name,
    scheduledDate: req.body.scheduledDate || new Date().toISOString().slice(0, 10),
    scheduledDay: Number(req.body.scheduledDay) || 1,
    appliedDate: req.body.status === 'aplicada' ? (req.body.appliedDate || new Date().toISOString().slice(0, 10)) : null,
    status: req.body.status || 'pendente',
    dosage: req.body.dosage || '',
    cost: Number(req.body.cost) || 0,
    notes: req.body.notes || '',
  };
  db.healthEvents.push(ev);
  writeDb(db);
  res.status(201).json(ev);
});

app.patch('/api/health-events/:id', (req, res) => {
  const db = readDb();
  const idx = db.healthEvents.findIndex((h) => h.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Registo sanitário não encontrado' });
  const updated = { ...db.healthEvents[idx], ...req.body };
  if (req.body.status === 'aplicada' && !updated.appliedDate) {
    updated.appliedDate = new Date().toISOString().slice(0, 10);
  }
  db.healthEvents[idx] = updated;
  writeDb(db);
  res.json(updated);
});

// --- INVENTORY & PURCHASES (AQUISIÇÕES E STOCK) ---
app.post('/api/inventory', (req, res) => {
  const db = readDb();
  const item = {
    id: crypto.randomUUID(),
    name: req.body.name,
    category: req.body.category || 'outro',
    unit: req.body.unit || 'unidades',
    quantity: Number(req.body.quantity) || 0,
    minStock: Number(req.body.minStock) || 0,
    unitCost: Number(req.body.unitCost) || 0,
    supplier: req.body.supplier || '',
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  db.inventory.push(item);
  writeDb(db);
  res.status(201).json(item);
});

app.put('/api/inventory/:id', (req, res) => {
  const db = readDb();
  const idx = db.inventory.findIndex((i) => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Item não encontrado' });
  db.inventory[idx] = {
    ...db.inventory[idx],
    ...req.body,
    id: req.params.id,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
  writeDb(db);
  res.json(db.inventory[idx]);
});

app.post('/api/purchases', (req, res) => {
  const db = readDb();
  const quantity = Number(req.body.quantity) || 0;
  const unitCost = Number(req.body.unitCost) || 0;
  const totalCost = req.body.totalCost !== undefined ? Number(req.body.totalCost) : quantity * unitCost;
  const date = req.body.date || new Date().toISOString().slice(0, 10);

  let inventoryId = req.body.inventoryId || null;
  let itemName = req.body.itemName || 'Insumo';
  let category = req.body.category || 'outro';
  let unit = req.body.unit || 'unidades';

  if (inventoryId) {
    const inv = db.inventory.find((i) => i.id === inventoryId);
    if (inv) {
      inv.quantity = Number((inv.quantity + quantity).toFixed(2));
      if (unitCost > 0) inv.unitCost = unitCost;
      if (req.body.supplier) inv.supplier = req.body.supplier;
      inv.updatedAt = date;
      itemName = inv.name;
      category = inv.category;
      unit = inv.unit;
    }
  } else if (req.body.addToInventory) {
    const newInv = {
      id: crypto.randomUUID(),
      name: itemName,
      category,
      unit,
      quantity,
      minStock: Number(req.body.minStock) || 0,
      unitCost,
      supplier: req.body.supplier || '',
      updatedAt: date,
    };
    db.inventory.push(newInv);
    inventoryId = newInv.id;
  }

  const purchase = {
    id: crypto.randomUUID(),
    date,
    inventoryId,
    itemName,
    category,
    quantity,
    unit,
    unitCost,
    totalCost,
    supplier: req.body.supplier || '',
    flockId: req.body.flockId || null,
    notes: req.body.notes || '',
  };
  db.purchases.push(purchase);
  writeDb(db);
  res.status(201).json(purchase);
});

// --- CLIENTS (CLIENTES FIXOS E NOVOS) ---
app.post('/api/clients', (req, res) => {
  const db = readDb();
  const client = {
    id: crypto.randomUUID(),
    name: req.body.name,
    type: req.body.type || 'novo',
    phone: req.body.phone || '',
    email: req.body.email || '',
    address: req.body.address || '',
    nif: req.body.nif || '',
    creditLimit: Number(req.body.creditLimit) || 0,
    notes: req.body.notes || '',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  db.clients.push(client);
  writeDb(db);
  res.status(201).json(client);
});

app.put('/api/clients/:id', (req, res) => {
  const db = readDb();
  const idx = db.clients.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Cliente não encontrado' });
  db.clients[idx] = { ...db.clients[idx], ...req.body, id: req.params.id };
  writeDb(db);
  res.json(db.clients[idx]);
});

// --- SALES & SLAUGHTER (VENDAS E ABATES) ---
app.post('/api/sales', (req, res) => {
  const db = readDb();
  const flock = db.flocks.find((f) => f.id === req.body.flockId);
  if (!flock) return res.status(404).json({ error: 'Lote não encontrado' });

  let clientId = req.body.clientId;
  let clientName = req.body.clientName || 'Cliente Balcão';

  if (!clientId && req.body.newClientName) {
    const newClient = {
      id: crypto.randomUUID(),
      name: req.body.newClientName,
      type: 'novo',
      phone: req.body.newClientPhone || '',
      email: '',
      address: req.body.newClientAddress || '',
      nif: '',
      creditLimit: 0,
      notes: 'Criado durante venda',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    db.clients.push(newClient);
    clientId = newClient.id;
    clientName = newClient.name;
  } else if (clientId) {
    const cli = db.clients.find((c) => c.id === clientId);
    if (cli) clientName = cli.name;
  }

  const quantityBirds = Number(req.body.quantityBirds) || 0;
  const totalWeightKg = Number(req.body.totalWeightKg) || 0;
  const unitPrice = Number(req.body.unitPrice) || 0;
  const priceBasis = req.body.priceBasis || 'por_ave';
  const totalAmount =
    req.body.totalAmount !== undefined
      ? Number(req.body.totalAmount)
      : priceBasis === 'por_kg'
        ? totalWeightKg * unitPrice
        : quantityBirds * unitPrice;

  const paidAmount = req.body.paidAmount !== undefined ? Number(req.body.paidAmount) : totalAmount;
  const paymentStatus =
    paidAmount >= totalAmount ? 'pago' : paidAmount > 0 ? 'parcial' : 'pendente';

  const sale = {
    id: crypto.randomUUID(),
    date: req.body.date || new Date().toISOString().slice(0, 10),
    flockId: flock.id,
    clientId: clientId || null,
    clientName,
    saleType: req.body.saleType || 'ave_viva',
    quantityBirds,
    totalWeightKg,
    unitPrice,
    priceBasis,
    totalAmount,
    paidAmount,
    paymentStatus,
    paymentMethod: req.body.paymentMethod || 'Dinheiro',
    notes: req.body.notes || '',
  };

  db.sales.push(sale);
  flock.currentCount = Math.max(0, flock.currentCount - quantityBirds);
  if (flock.currentCount === 0 && req.body.closeFlockIfZero) {
    flock.status = 'encerrado';
    flock.closedDate = sale.date;
    const coop = db.coops.find((c) => c.id === flock.coopId);
    if (coop) coop.status = 'livre';
  } else if (flock.status === 'ativo' && quantityBirds > 0 && req.body.markEmAbate) {
    flock.status = 'em_abate';
  }

  writeDb(db);
  res.status(201).json(sale);
});

app.patch('/api/sales/:id/payment', (req, res) => {
  const db = readDb();
  const sale = db.sales.find((s) => s.id === req.params.id);
  if (!sale) return res.status(404).json({ error: 'Venda não encontrada' });
  const paidAmount = Number(req.body.paidAmount);
  sale.paidAmount = Math.min(sale.totalAmount, Math.max(0, paidAmount));
  sale.paymentStatus =
    sale.paidAmount >= sale.totalAmount ? 'pago' : sale.paidAmount > 0 ? 'parcial' : 'pendente';
  writeDb(db);
  res.json(sale);
});

// Serve static build in production
if (process.env.NODE_ENV === 'production') {
  const distDir = path.join(__dirname, '..', 'dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`AviGestão API a correr em http://localhost:${PORT}`);
});
