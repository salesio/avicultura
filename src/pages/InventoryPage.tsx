import { useState } from 'react';
import { AlertTriangle, Package, Plus, ShoppingCart } from 'lucide-react';
import type { AppState, InventoryCategory } from '../types';
import { api } from '../api';
import { formatCurrency, formatDate } from '../utils/format';

interface Props {
  state: AppState;
  onRefresh: () => Promise<void>;
}

const CAT_NAMES: Record<InventoryCategory, string> = {
  racao_a1: 'Ração A1 (Saco 50kg)',
  racao_a2: 'Ração A2 (Saco 50kg)',
  vacina: 'Vacinas',
  vitamina: 'Vitaminas',
  cama: 'Cama (Serradura / Casca)',
  carvao: 'Carvão (Dias s/ Energia)',
  energia: 'Energia (Credelec)',
  mao_de_obra: 'Mão de Obra / Ajudante',
  pintos: 'Pintos',
  outro: 'Outros Insumos',
};

export function InventoryPage({ state, onRefresh }: Props) {
  const [showPurchase, setShowPurchase] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [inventoryId, setInventoryId] = useState(state.inventory[0]?.id || '');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('racao_a1');
  const [unit, setUnit] = useState('kg');
  const [quantity, setQuantity] = useState('2');
  const [unitCost, setUnitCost] = useState('2100');
  const [supplier, setSupplier] = useState('');
  const [flockId, setFlockId] = useState('');
  const [notes, setNotes] = useState('');

  const handleSelectExistingItem = (id: string) => {
    setInventoryId(id);
    const item = state.inventory.find((i) => i.id === id);
    if (!item) return;
    setUnitCost(String(item.unitCost));
    setSupplier(item.supplier || '');
    if (item.category === 'racao_a1') setQuantity('2');
    else if (item.category === 'racao_a2') setQuantity('3');
    else if (item.category === 'cama') setQuantity('5');
    else if (item.category === 'vacina' || item.category === 'vitamina') setQuantity('2');
    else if (item.category === 'energia' || item.category === 'mao_de_obra') setQuantity('1');
    else setQuantity('2');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createPurchase({
      inventoryId: mode === 'existing' ? inventoryId : null,
      addToInventory: mode === 'new',
      itemName,
      category,
      unit,
      quantity: Number(quantity),
      unitCost: Number(unitCost),
      supplier,
      flockId: flockId || null,
      notes,
    });
    setShowPurchase(false);
    setItemName('');
    setNotes('');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#005c2e]">Aquisições & Stock</h2>
          <p className="text-sm text-stone-500">
            Controlo de Ração A1, Ração A2, vacinas, vitaminas, cama (serradura / casca de arroz) e pintos.
          </p>
        </div>
        <button
          onClick={() => setShowPurchase(!showPurchase)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#fcd116]" /> Registar Aquisição
        </button>
      </div>

      {showPurchase && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mode === 'existing'
                  ? 'bg-[#007a3d] text-white'
                  : 'bg-stone-100 text-stone-700'
              }`}
            >
              Repor Item do Stock
            </button>
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                mode === 'new' ? 'bg-[#007a3d] text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              Novo Insumo
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {mode === 'existing' ? (
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Item em Stock
                </label>
                <select
                  value={inventoryId}
                  onChange={(e) => handleSelectExistingItem(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                >
                  {state.inventory.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} (Atual: {i.quantity} {i.unit})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Nome</label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Ex: Desinfetante Virkon"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    {Object.entries(CAT_NAMES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Unidade</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="kg, sacos, frascos..."
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Quantidade</label>
              <input
                type="number"
                required
                min={0.1}
                step="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Custo Unitário ({state.settings.currency})
              </label>
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Fornecedor</label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Nome do fornecedor"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Associar ao Lote (opcional)
              </label>
              <select
                value={flockId}
                onChange={(e) => setFlockId(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
              >
                <option value="">Stock Geral</option>
                {state.flocks.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Notas</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: 10 sacos de 50kg"
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-stone-600">
              Total da Aquisição:{' '}
              <strong className="text-stone-900">
                {formatCurrency(Number(quantity) * Number(unitCost), state.settings.currency)}
              </strong>
            </span>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
            >
              Confirmar Aquisição
            </button>
          </div>
        </form>
      )}

      {/* Inventory Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.inventory.map((item) => {
          const isLow = item.quantity <= item.minStock;
          return (
            <div
              key={item.id}
              className={`bg-white rounded-xl border p-4 shadow-xs space-y-2 ${
                isLow ? 'border-rose-300 bg-rose-50/30' : 'border-stone-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium uppercase text-stone-500">
                    {CAT_NAMES[item.category]}
                  </span>
                  <h3 className="font-semibold text-stone-900">{item.name}</h3>
                </div>
                {isLow ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <Package className="w-4 h-4 text-[#007a3d] shrink-0" />
                )}
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-2xl font-bold text-stone-900">
                  {item.quantity}{' '}
                  <span className="text-sm font-normal text-stone-500">
                    {item.unit}
                    {item.unit.includes('50kg') ? ` (${Math.round(item.quantity * 50)} kg)` : ''}
                  </span>
                </span>
                <span className="text-xs text-stone-500">
                  Mín: {item.minStock} {item.unit}
                </span>
              </div>
              <div className="text-xs text-stone-500 flex justify-between pt-1 border-t border-stone-100">
                <span>{item.supplier || '—'}</span>
                <span>{formatCurrency(item.unitCost, state.settings.currency)}/{item.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Purchase History */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3">
        <h3 className="font-semibold text-[#005c2e] flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-[#007a3d]" /> Histórico de Aquisições
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 uppercase border-b border-stone-200">
              <tr>
                <th className="py-2 pr-4">Data</th>
                <th className="py-2 pr-4">Item</th>
                <th className="py-2 pr-4">Qtd.</th>
                <th className="py-2 pr-4">Fornecedor</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[...state.purchases].reverse().map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 pr-4 text-stone-600">{formatDate(p.date)}</td>
                  <td className="py-2.5 pr-4 font-medium text-stone-900">
                    {p.itemName}
                    {p.notes && <span className="block text-xs text-stone-400">{p.notes}</span>}
                  </td>
                  <td className="py-2.5 pr-4">
                    {p.quantity} {p.unit}
                  </td>
                  <td className="py-2.5 pr-4 text-stone-600">{p.supplier || '—'}</td>
                  <td className="py-2.5 text-right font-semibold text-stone-900">
                    {formatCurrency(p.totalCost, state.settings.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
