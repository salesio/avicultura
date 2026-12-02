import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Package,
  Syringe,
  TrendingUp,
} from 'lucide-react';
import { ChickenIcon } from '../components/ChickenIcon';
import type { AppState } from '../types';
import {
  computeFlockMetrics,
  formatCurrency,
  formatDate,
  formatNumber,
  getFlockAgeDays,
} from '../utils/format';
import { GrowthChart } from '../components/GrowthChart';

interface Props {
  state: AppState;
  onNavigate: (tab: string) => void;
}

export function DashboardPage({ state, onNavigate }: Props) {
  const { settings, coops, flocks, growthLogs, healthEvents, inventory, purchases, sales } = state;
  const activeFlocks = flocks.filter((f) => f.status !== 'encerrado');
  const primaryFlock = activeFlocks[0] || flocks[0];
  const primaryMetrics = primaryFlock ? computeFlockMetrics(primaryFlock, growthLogs) : null;

  const totalLiveBirds = activeFlocks.reduce((s, f) => s + f.currentCount, 0);
  const totalRevenue = sales.reduce((s, x) => s + x.totalAmount, 0);
  const totalPurchases = purchases.reduce((s, x) => s + x.totalCost, 0);
  const totalHealthCost = healthEvents.reduce((s, x) => s + (x.cost || 0), 0);
  const totalCosts = totalPurchases + totalHealthCost;
  const netBalance = totalRevenue - totalCosts;

  const lowStock = inventory.filter((i) => i.quantity <= i.minStock);
  const pendingHealth = healthEvents
    .filter((h) => h.status === 'pendente')
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  // Feed totals across active/primary flock for visual bar
  const feedA1 = primaryMetrics?.feedA1Kg || 0;
  const feedA2 = primaryMetrics?.feedA2Kg || 0;
  const totalFeed = Math.max(1, feedA1 + feedA2);
  const revCostMax = Math.max(1, totalRevenue, totalCosts);

  return (
    <div className="space-y-3 sm:space-y-5">
      {/* Compact 2x2 KPI Grid — fits above the fold on mobile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <button
          onClick={() => onNavigate('lotes')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3 sm:p-4 shadow-xs hover:border-[#007a3d]/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            <span>Aves Vivas</span>
            <span className="w-6 h-6 rounded-lg bg-[#007a3d]/10 text-[#007a3d] flex items-center justify-center">
              <ChickenIcon className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-1 text-xl sm:text-2xl font-extrabold text-stone-900">
            {formatNumber(totalLiveBirds)}
          </div>
          <div className="text-[11px] text-[#007a3d] font-medium truncate">
            {activeFlocks.length} lote(s) ativo(s) • {primaryMetrics ? `${primaryMetrics.latestWeightGrams}g méd.` : '—'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('vendas')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3 sm:p-4 shadow-xs hover:border-[#007a3d]/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            <span>Receitas</span>
            <span className="w-6 h-6 rounded-lg bg-[#fcd116]/25 text-[#8a6800] flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-1 text-lg sm:text-2xl font-extrabold text-[#007a3d] truncate">
            {formatCurrency(totalRevenue, settings.currency)}
          </div>
          <div className="text-[11px] text-stone-500 truncate">{sales.length} venda(s) registada(s)</div>
        </button>

        <button
          onClick={() => onNavigate('stock')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3 sm:p-4 shadow-xs hover:border-[#007a3d]/40 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-stone-500">
            <span>Custos</span>
            <span className="w-6 h-6 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <Package className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="mt-1 text-lg sm:text-2xl font-extrabold text-stone-900 truncate">
            {formatCurrency(totalCosts, settings.currency)}
          </div>
          <div className="text-[11px] text-stone-500 truncate">Pintos, A1/A2 e vacinas</div>
        </button>

        <button
          onClick={() => onNavigate('relatorios')}
          className="text-left bg-gradient-to-br from-[#007a3d] to-[#005c2e] rounded-xl p-3 sm:p-4 shadow-xs text-white cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-[#fcd116]">
            <span>Resultado</span>
            <TrendingUp className="w-4 h-4 text-[#fcd116]" />
          </div>
          <div className="mt-1 text-lg sm:text-2xl font-extrabold truncate">
            {formatCurrency(netBalance, settings.currency)}
          </div>
          <div className="text-[11px] text-emerald-100 truncate">
            {netBalance >= 0 ? 'Lucro positivo' : 'Lote ativo em curso'}
          </div>
        </button>
      </div>

      {/* Primary Graphs Exposed Before Scrolling */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5">
        {/* Growth Curve Graph */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-emerald-900/10 p-3.5 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#fcd116] ring-2 ring-[#007a3d]" />
                Curva de Crescimento {primaryFlock ? `• ${primaryFlock.code}` : ''}
              </h2>
              {primaryFlock && primaryMetrics && (
                <p className="text-[11px] text-stone-500">
                  Dia {getFlockAgeDays(primaryFlock)}/{primaryFlock.targetSlaughterDays} • Mort.{' '}
                  {primaryMetrics.mortalityPct.toFixed(1)}% • CA{' '}
                  {primaryMetrics.fcr > 0 ? primaryMetrics.fcr.toFixed(2) : '—'}
                </p>
              )}
            </div>
            <button
              onClick={() => onNavigate('lotes')}
              className="text-xs font-semibold text-[#007a3d] bg-[#fcd116]/30 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer hover:bg-[#fcd116]/50"
            >
              Lotes <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {primaryFlock && primaryMetrics ? (
            <GrowthChart
              logs={primaryMetrics.flockLogs}
              targetWeightGrams={primaryFlock.targetWeightGrams}
              compact
            />
          ) : (
            <p className="text-xs text-stone-500 py-6 text-center">
              Crie um lote para visualizar a curva de crescimento.
            </p>
          )}
        </div>

        {/* Financial + Feed Mini-Graphs */}
        <div className="bg-white rounded-xl border border-emerald-900/10 p-3.5 sm:p-5 shadow-xs flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-stone-900">Balanço & Ração</h2>
              <button
                onClick={() => onNavigate('relatorios')}
                className="text-[11px] font-semibold text-[#007a3d] hover:underline cursor-pointer"
              >
                Relatórios →
              </button>
            </div>

            {/* Revenue vs Cost Bars */}
            <div className="space-y-2 text-xs">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-stone-600 font-medium">Receita Vendas</span>
                  <span className="font-bold text-[#007a3d]">
                    {formatCurrency(totalRevenue, settings.currency)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#007a3d] rounded-full"
                    style={{ width: `${Math.round((totalRevenue / revCostMax) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="text-stone-600 font-medium">Investimento Total</span>
                  <span className="font-bold text-stone-800">
                    {formatCurrency(totalCosts, settings.currency)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#fcd116] rounded-full"
                    style={{ width: `${Math.round((totalCosts / revCostMax) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Ração A1 vs A2 Bar */}
          <div className="pt-2.5 border-t border-stone-100">
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="font-semibold text-stone-700">Consumo Ração (Lote Atual)</span>
              <span className="text-stone-500">{feedA1 + feedA2} kg</span>
            </div>
            <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#fcd116]"
                style={{ width: `${Math.round((feedA1 / totalFeed) * 100)}%` }}
                title={`Ração A1: ${feedA1} kg`}
              />
              <div
                className="h-full bg-[#007a3d]"
                style={{ width: `${Math.round((feedA2 / totalFeed) * 100)}%` }}
                title={`Ração A2: ${feedA2} kg`}
              />
            </div>
            <div className="flex justify-between text-[11px] text-stone-600 mt-1.5">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#fcd116]" /> A1: <strong>{feedA1}kg</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#007a3d]" /> A2: <strong>{feedA2}kg</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Strips: Vaccines, Stock Alerts, Coop Readiness */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          onClick={() => onNavigate('lotes')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3.5 shadow-xs flex items-start gap-3 cursor-pointer hover:border-[#007a3d]/40"
        >
          <div className="w-9 h-9 rounded-lg bg-[#fcd116]/25 text-[#8a6800] flex items-center justify-center shrink-0">
            <Syringe className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-stone-900">Vacinas & Vitaminas</div>
            {pendingHealth.length > 0 ? (
              <p className="text-xs text-stone-600 truncate mt-0.5">
                Próx: {pendingHealth[0].name} ({formatDate(pendingHealth[0].scheduledDate)})
              </p>
            ) : (
              <p className="text-xs text-[#007a3d] flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Plano sanitário em dia
              </p>
            )}
          </div>
        </button>

        <button
          onClick={() => onNavigate('capoeiras')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3.5 shadow-xs flex items-start gap-3 cursor-pointer hover:border-[#007a3d]/40"
        >
          <div className="w-9 h-9 rounded-lg bg-[#007a3d]/10 text-[#007a3d] flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-stone-900">Capoeiras ({coops.length})</div>
            <p className="text-xs text-stone-600 truncate mt-0.5">
              {coops
                .map((c) => `${c.name.split('—')[0].trim()}: ${c.checklist.filter((t) => t.completed).length}/${c.checklist.length}`)
                .join(' • ')}
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate('stock')}
          className="text-left bg-white rounded-xl border border-emerald-900/10 p-3.5 shadow-xs flex items-start gap-3 cursor-pointer hover:border-[#007a3d]/40"
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              lowStock.length > 0 ? 'bg-rose-100 text-rose-700' : 'bg-[#007a3d]/10 text-[#007a3d]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-stone-900">Estado do Stock</div>
            {lowStock.length > 0 ? (
              <p className="text-xs text-rose-700 font-medium truncate mt-0.5">
                Baixo: {lowStock.map((i) => i.name).join(', ')}
              </p>
            ) : (
              <p className="text-xs text-[#007a3d] mt-0.5">
                Ração A1, A2 e insumos em nível normal
              </p>
            )}
          </div>
        </button>
      </div>
    </div>
  );
}
