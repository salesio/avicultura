import { useState } from 'react';
import { CheckCircle2, Plus, Receipt, Star, UserPlus, Users } from 'lucide-react';
import type { AppState, Client } from '../types';
import { api } from '../api';
import { formatCurrency, formatDate } from '../utils/format';

interface Props {
  state: AppState;
  onRefresh: () => Promise<void>;
}

export function ClientsSalesPage({ state, onRefresh }: Props) {
  const [subTab, setSubTab] = useState<'vendas' | 'clientes'>('vendas');
  const [clientFilter, setClientFilter] = useState<'todos' | 'fixo' | 'novo'>('todos');

  // Sale form
  const [showNewSale, setShowNewSale] = useState(false);
  const activeOrAbateFlocks = state.flocks.filter((f) => f.currentCount > 0 || f.status !== 'encerrado');
  const [flockId, setFlockId] = useState(activeOrAbateFlocks[0]?.id || state.flocks[0]?.id || '');
  const [clientMode, setClientMode] = useState<'existing' | 'new'>('existing');
  const [clientId, setClientId] = useState(state.clients[0]?.id || '');
  const [newClientName, setNewClientName] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [saleType, setSaleType] = useState<'ave_viva' | 'ave_abatida'>('ave_abatida');
  const [quantityBirds, setQuantityBirds] = useState('50');
  const [totalWeightKg, setTotalWeightKg] = useState('95');
  const [priceBasis, setPriceBasis] = useState<'por_ave' | 'por_kg'>('por_kg');
  const [unitPrice, setUnitPrice] = useState('220');
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Dinheiro');
  const [closeFlockIfZero, setCloseFlockIfZero] = useState(true);
  const [saleNotes, setSaleNotes] = useState('');

  // New client form
  const [showNewClient, setShowNewClient] = useState(false);
  const [cName, setCName] = useState('');
  const [cType, setCType] = useState<'fixo' | 'novo'>('fixo');
  const [cPhone, setCPhone] = useState('');
  const [cAddress, setCAddress] = useState('');
  const [cCreditLimit, setCCreditLimit] = useState('0');
  const [cNotes, setCNotes] = useState('');

  const computedTotal =
    priceBasis === 'por_kg'
      ? (Number(totalWeightKg) || 0) * (Number(unitPrice) || 0)
      : (Number(quantityBirds) || 0) * (Number(unitPrice) || 0);

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createSale({
      flockId: flockId || state.flocks[0]?.id,
      clientId: clientMode === 'existing' ? clientId : null,
      newClientName: clientMode === 'new' ? newClientName : undefined,
      newClientPhone: clientMode === 'new' ? newClientPhone : undefined,
      saleType,
      quantityBirds: Number(quantityBirds),
      totalWeightKg: Number(totalWeightKg),
      priceBasis,
      unitPrice: Number(unitPrice),
      totalAmount: computedTotal,
      paidAmount: paidAmount === '' ? computedTotal : Number(paidAmount),
      paymentMethod,
      closeFlockIfZero,
      markEmAbate: true,
      notes: saleNotes,
    });
    setShowNewSale(false);
    setNewClientName('');
    setNewClientPhone('');
    setPaidAmount('');
    setSaleNotes('');
    await onRefresh();
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    await api.createClient({
      name: cName.trim(),
      type: cType,
      phone: cPhone,
      address: cAddress,
      creditLimit: Number(cCreditLimit) || 0,
      notes: cNotes,
    });
    setCName('');
    setCPhone('');
    setCAddress('');
    setCNotes('');
    setShowNewClient(false);
    await onRefresh();
  };

  const handlePromoteClient = async (c: Client) => {
    await api.updateClient(c.id, { type: c.type === 'novo' ? 'fixo' : 'novo' });
    await onRefresh();
  };

  const handleMarkPaid = async (saleId: string, totalAmount: number) => {
    await api.updateSalePayment(saleId, totalAmount);
    await onRefresh();
  };

  const filteredClients = state.clients.filter((c) =>
    clientFilter === 'todos' ? true : c.type === clientFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#005c2e]">Vendas, Abates & Clientes</h2>
          <p className="text-sm text-stone-500">
            Controlo de saída de aves (vivas ou abatidas) e gestão de clientes fixos e novos.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSubTab('vendas');
              setShowNewSale(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#fcd116]" /> Nova Venda / Abate
          </button>
          <button
            onClick={() => {
              setSubTab('clientes');
              setShowNewClient(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fcd116] text-[#004d25] text-sm font-semibold hover:bg-[#eab308] cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Novo Cliente
          </button>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 border-b border-stone-200 pb-2">
        <button
          onClick={() => setSubTab('vendas')}
          className={`px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${
            subTab === 'vendas' ? 'bg-[#007a3d] text-white' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Receipt className="w-4 h-4" /> Vendas & Abates ({state.sales.length})
        </button>
        <button
          onClick={() => setSubTab('clientes')}
          className={`px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${
            subTab === 'clientes' ? 'bg-[#007a3d] text-white' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Users className="w-4 h-4" /> Clientes Fixos & Novos ({state.clients.length})
        </button>
      </div>

      {subTab === 'vendas' && (
        <div className="space-y-6">
          {showNewSale && (
            <form
              onSubmit={handleCreateSale}
              className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 shadow-xs"
            >
              <h3 className="font-semibold text-stone-900">Registar Venda / Abate</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Lote</label>
                  <select
                    value={flockId}
                    onChange={(e) => setFlockId(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    {state.flocks.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code} ({f.currentCount} aves disp.)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Tipo de Cliente</label>
                  <select
                    value={clientMode}
                    onChange={(e) => setClientMode(e.target.value as 'existing' | 'new')}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="existing">Cliente Existente</option>
                    <option value="new">Novo Cliente (Registo Rápido)</option>
                  </select>
                </div>

                {clientMode === 'existing' ? (
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-600 mb-1">Cliente</label>
                    <select
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                    >
                      {state.clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.type === 'fixo' ? 'Fixo' : 'Novo'})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        Nome do Novo Cliente
                      </label>
                      <input
                        type="text"
                        required
                        value={newClientName}
                        onChange={(e) => setNewClientName(e.target.value)}
                        placeholder="Ex: João Carlos"
                        className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">Telefone</label>
                      <input
                        type="text"
                        value={newClientPhone}
                        onChange={(e) => setNewClientPhone(e.target.value)}
                        placeholder="+258 84..."
                        className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Produto</label>
                  <select
                    value={saleType}
                    onChange={(e) => setSaleType(e.target.value as 'ave_viva' | 'ave_abatida')}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="ave_abatida">Ave Abatida (Limpa)</option>
                    <option value="ave_viva">Ave Viva</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Qtd. Aves</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantityBirds}
                    onChange={(e) => setQuantityBirds(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Peso Total (kg)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={totalWeightKg}
                    onChange={(e) => setTotalWeightKg(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Base de Preço</label>
                  <select
                    value={priceBasis}
                    onChange={(e) => setPriceBasis(e.target.value as 'por_ave' | 'por_kg')}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="por_kg">Por Kg</option>
                    <option value="por_ave">Por Ave</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Preço Unitário ({state.settings.currency})
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Valor Pago Agora (vazio = total)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    placeholder={String(computedTotal)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Pagamento</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="M-Pesa">M-Pesa / Mobile</option>
                    <option value="Transferência">Transferência Bancária</option>
                    <option value="Crédito / Fiado">Crédito (A Prazo)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Notas</label>
                  <input
                    type="text"
                    value={saleNotes}
                    onChange={(e) => setSaleNotes(e.target.value)}
                    placeholder="Entrega, observações..."
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                <label className="inline-flex items-center gap-2 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={closeFlockIfZero}
                    onChange={(e) => setCloseFlockIfZero(e.target.checked)}
                  />
                  Encerrar lote automaticamente se aves restantes chegarem a 0
                </label>
                <div className="flex items-center gap-4">
                  <span className="text-sm">
                    Total:{' '}
                    <strong className="text-emerald-700">
                      {formatCurrency(computedTotal, state.settings.currency)}
                    </strong>
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
                  >
                    Confirmar Venda
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Sales Table */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-stone-500 uppercase border-b border-stone-200">
                <tr>
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3">Cliente</th>
                  <th className="py-2 pr-3">Tipo</th>
                  <th className="py-2 pr-3">Qtd / Peso</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {[...state.sales].reverse().map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 pr-3 text-stone-600">{formatDate(s.date)}</td>
                    <td className="py-2.5 pr-3 font-medium text-stone-900">{s.clientName}</td>
                    <td className="py-2.5 pr-3 text-xs">
                      {s.saleType === 'ave_abatida' ? 'Ave Abatida' : 'Ave Viva'}
                    </td>
                    <td className="py-2.5 pr-3">
                      {s.quantityBirds} aves ({s.totalWeightKg} kg)
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">
                      {formatCurrency(s.totalAmount, state.settings.currency)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          s.paymentStatus === 'pago'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.paymentStatus === 'parcial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {s.paymentStatus === 'pago'
                          ? 'Pago'
                          : s.paymentStatus === 'parcial'
                            ? `Parcial (${formatCurrency(s.paidAmount, state.settings.currency)})`
                            : 'Pendente'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {s.paymentStatus !== 'pago' ? (
                        <button
                          onClick={() => handleMarkPaid(s.id, s.totalAmount)}
                          className="text-xs px-2.5 py-1 rounded bg-[#007a3d] text-white hover:bg-[#005c2e] cursor-pointer"
                        >
                          Liquidar
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {s.paymentMethod}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'clientes' && (
        <div className="space-y-4">
          {showNewClient && (
            <form
              onSubmit={handleCreateClient}
              className="bg-white border border-stone-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 shadow-xs"
            >
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Nome / Empresa</label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Categoria</label>
                <select
                  value={cType}
                  onChange={(e) => setCType(e.target.value as 'fixo' | 'novo')}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                >
                  <option value="fixo">Cliente Fixo (Recorrente)</option>
                  <option value="novo">Cliente Novo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Telefone</label>
                <input
                  type="text"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Morada / Local</label>
                <input
                  type="text"
                  value={cAddress}
                  onChange={(e) => setCAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Limite Crédito ({state.settings.currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={cCreditLimit}
                  onChange={(e) => setCCreditLimit(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
                >
                  Guardar Cliente
                </button>
              </div>
            </form>
          )}

          <div className="flex gap-2">
            {(['todos', 'fixo', 'novo'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setClientFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  clientFilter === f
                    ? 'bg-[#007a3d] text-white'
                    : 'bg-white border border-stone-200 text-stone-700'
                }`}
              >
                {f === 'todos' ? 'Todos' : f === 'fixo' ? 'Clientes Fixos' : 'Clientes Novos'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClients.map((c) => {
              const cliSales = state.sales.filter((s) => s.clientId === c.id);
              const totalSpent = cliSales.reduce((s, x) => s + x.totalAmount, 0);
              const totalPending = cliSales.reduce(
                (s, x) => s + Math.max(0, x.totalAmount - x.paidAmount),
                0
              );

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-stone-900">{c.name}</h4>
                      <p className="text-xs text-stone-500">
                        {c.phone || 'Sem telefone'} • {c.address || 'Sem morada'}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-medium inline-flex items-center gap-1 ${
                        c.type === 'fixo'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {c.type === 'fixo' && <Star className="w-3 h-3" />}
                      {c.type === 'fixo' ? 'Fixo' : 'Novo'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-stone-100">
                    <div>
                      <span className="text-stone-500">Total Comprado:</span>
                      <div className="font-bold text-stone-900">
                        {formatCurrency(totalSpent, state.settings.currency)}
                      </div>
                    </div>
                    <div>
                      <span className="text-stone-500">Saldo Pendente:</span>
                      <div
                        className={`font-bold ${
                          totalPending > 0 ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatCurrency(totalPending, state.settings.currency)}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-1">
                    <span className="text-[11px] text-stone-400">
                      {cliSales.length} compra(s)
                    </span>
                    <button
                      onClick={() => handlePromoteClient(c)}
                      className="text-xs text-amber-700 font-medium hover:underline cursor-pointer"
                    >
                      {c.type === 'novo' ? 'Promover a Cliente Fixo' : 'Marcar como Novo'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
