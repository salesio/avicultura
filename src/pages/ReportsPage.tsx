import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AppState } from '../types';
import { CustomSelect } from '../components/CustomSelect';
import { computeFlockMetrics, formatCurrency, formatDate } from '../utils/format';

interface Props {
  state: AppState;
}

export function ReportsPage({ state }: Props) {
  const [selectedFlockId, setSelectedFlockId] = useState<string>('todos');

  const flocksToShow =
    selectedFlockId === 'todos'
      ? state.flocks
      : state.flocks.filter((f) => f.id === selectedFlockId);

  const relevantSales =
    selectedFlockId === 'todos'
      ? state.sales
      : state.sales.filter((s) => s.flockId === selectedFlockId);

  const relevantPurchases =
    selectedFlockId === 'todos'
      ? state.purchases
      : state.purchases.filter((p) => p.flockId === selectedFlockId);

  const relevantHealth =
    selectedFlockId === 'todos'
      ? state.healthEvents
      : state.healthEvents.filter((h) => h.flockId === selectedFlockId);

  const totalRevenue = relevantSales.reduce((s, x) => s + x.totalAmount, 0);
  const totalReceived = relevantSales.reduce((s, x) => s + x.paidAmount, 0);
  const totalPurchasesCost = relevantPurchases.reduce((s, x) => s + x.totalCost, 0);
  const totalHealthCost = relevantHealth.reduce((s, x) => s + (x.cost || 0), 0);
  const totalCosts = totalPurchasesCost + totalHealthCost;
  const netProfit = totalRevenue - totalCosts;
  const roiPct = totalCosts > 0 ? (netProfit / totalCosts) * 100 : 0;

  const handleExportCsv = () => {
    const rows = [
      ['Lote', 'Linhagem', 'Entrada', 'Estado', 'Aves Iniciais', 'Mortalidade %', 'Peso Medio (g)', 'Racao A1 (kg)', 'Racao A2 (kg)', 'CA (FCR)', 'Receita', 'Custos', 'Lucro'],
      ...flocksToShow.map((f) => {
        const m = computeFlockMetrics(f, state.growthLogs);
        const rev = state.sales
          .filter((s) => s.flockId === f.id)
          .reduce((s, x) => s + x.totalAmount, 0);
        const cost =
          state.purchases
            .filter((p) => p.flockId === f.id)
            .reduce((s, x) => s + x.totalCost, 0) +
          state.healthEvents
            .filter((h) => h.flockId === f.id)
            .reduce((s, x) => s + (x.cost || 0), 0);
        return [
          f.code,
          f.lineage,
          f.entryDate,
          f.status,
          String(f.initialCount),
          m.mortalityPct.toFixed(1),
          String(m.latestWeightGrams),
          String(m.feedA1Kg),
          String(m.feedA2Kg),
          m.fcr > 0 ? m.fcr.toFixed(2) : '-',
          rev.toFixed(2),
          cost.toFixed(2),
          (rev - cost).toFixed(2),
        ];
      }),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-avicultura-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#005c2e]">Relatórios & Finanças</h2>
          <p className="text-sm text-stone-500">
            Desempenho técnico (crescimento, mortalidade, conversão alimentar) e rentabilidade por lote.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="min-w-[200px]">
            <CustomSelect
              title="Filtrar por Lote"
              value={selectedFlockId}
              onChange={setSelectedFlockId}
              options={[
                { value: 'todos', label: 'Todos os Lotes (Geral)' },
                ...state.flocks.map((f) => ({
                  value: f.id,
                  label: `${f.code} (${f.lineage})`,
                })),
              ]}
            />
          </div>

          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Exportar CSV
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#fcd116]" /> Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="text-xs text-stone-500 uppercase font-medium">Receita Total</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatCurrency(totalRevenue, state.settings.currency)}
          </div>
          <div className="text-xs text-stone-500 mt-1">
            Recebido: {formatCurrency(totalReceived, state.settings.currency)}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="text-xs text-stone-500 uppercase font-medium">Custos Totais</div>
          <div className="text-2xl font-bold text-stone-900 mt-1">
            {formatCurrency(totalCosts, state.settings.currency)}
          </div>
          <div className="text-xs text-stone-500 mt-1">
            Aquisições + Vacinas/Vitaminas
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="text-xs text-stone-500 uppercase font-medium">Lucro Líquido</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatCurrency(netProfit, state.settings.currency)}
          </div>
          <div className="text-xs text-stone-500 mt-1">Receita menos Custos</div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="text-xs text-stone-500 uppercase font-medium">Retorno (ROI)</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              roiPct >= 0 ? 'text-amber-700' : 'text-rose-700'
            }`}
          >
            {roiPct.toFixed(1)}%
          </div>
          <div className="text-xs text-stone-500 mt-1">Sobre o capital investido</div>
        </div>
      </div>

      {/* Flock Performance Table */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3 overflow-x-auto">
        <h3 className="font-semibold text-[#005c2e]">Desempenho por Lote (Do Princípio ao Fim)</h3>
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-stone-500 uppercase border-b border-stone-200">
            <tr>
              <th className="py-2 pr-3">Lote</th>
              <th className="py-2 pr-3">Entrada</th>
              <th className="py-2 pr-3">Aves</th>
              <th className="py-2 pr-3">Mort.</th>
              <th className="py-2 pr-3">Peso Méd.</th>
              <th className="py-2 pr-3">Ração A1 / A2</th>
              <th className="py-2 pr-3">CA</th>
              <th className="py-2 pr-3">Receita</th>
              <th className="py-2 pr-3">Custos</th>
              <th className="py-2 text-right">Lucro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {flocksToShow.map((f) => {
              const m = computeFlockMetrics(f, state.growthLogs);
              const rev = state.sales
                .filter((s) => s.flockId === f.id)
                .reduce((s, x) => s + x.totalAmount, 0);
              const cost =
                state.purchases
                  .filter((p) => p.flockId === f.id)
                  .reduce((s, x) => s + x.totalCost, 0) +
                state.healthEvents
                  .filter((h) => h.flockId === f.id)
                  .reduce((s, x) => s + (x.cost || 0), 0);
              const profit = rev - cost;

              return (
                <tr key={f.id}>
                  <td className="py-2.5 pr-3 font-semibold text-stone-900">
                    {f.code}
                    <span className="block text-[11px] font-normal text-stone-500">{f.lineage}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-stone-600">{formatDate(f.entryDate)}</td>
                  <td className="py-2.5 pr-3">{f.initialCount}</td>
                  <td className="py-2.5 pr-3">{m.mortalityPct.toFixed(1)}%</td>
                  <td className="py-2.5 pr-3">{m.latestWeightGrams} g</td>
                  <td className="py-2.5 pr-3 text-xs">
                    {m.feedA1Kg}kg / {m.feedA2Kg}kg
                  </td>
                  <td className="py-2.5 pr-3 font-medium">
                    {m.fcr > 0 ? m.fcr.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-emerald-700 font-medium">
                    {formatCurrency(rev, state.settings.currency)}
                  </td>
                  <td className="py-2.5 pr-3 text-stone-700">
                    {formatCurrency(cost, state.settings.currency)}
                  </td>
                  <td
                    className={`py-2.5 text-right font-bold ${
                      profit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {formatCurrency(profit, state.settings.currency)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
