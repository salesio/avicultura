import {
  AlertTriangle,
  Bird,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Package,
  Syringe,
  TrendingUp,
} from 'lucide-react';
import type { AppState } from '../types';
import {
  computeFlockMetrics,
  formatCurrency,
  formatDate,
  formatNumber,
  getFlockAgeDays,
} from '../utils/format';

interface Props {
  state: AppState;
  onNavigate: (tab: string) => void;
}

export function DashboardPage({ state, onNavigate }: Props) {
  const { settings, coops, flocks, growthLogs, healthEvents, inventory, purchases, sales } = state;
  const activeFlocks = flocks.filter((f) => f.status !== 'encerrado');
  const totalLiveBirds = activeFlocks.reduce((s, f) => s + f.currentCount, 0);

  const totalRevenue = sales.reduce((s, x) => s + x.totalAmount, 0);
  const totalPurchases = purchases.reduce((s, x) => s + x.totalCost, 0);
  const totalHealthCost = healthEvents.reduce((s, x) => s + (x.cost || 0), 0);
  const netBalance = totalRevenue - (totalPurchases + totalHealthCost);

  const lowStock = inventory.filter((i) => i.quantity <= i.minStock);
  const pendingHealth = healthEvents
    .filter((h) => h.status === 'pendente')
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-stone-900">Painel Principal</h2>
        <p className="text-sm text-stone-500">
          Visão geral da {settings.farmName} — do preparo da capoeira até ao abate e venda.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium uppercase">
            <span>Aves Vivas em Lotes</span>
            <Bird className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">{formatNumber(totalLiveBirds)}</div>
          <div className="mt-1 text-xs text-stone-500">
            {activeFlocks.length} lote(s) ativo(s) em {coops.length} capoeira(s)
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium uppercase">
            <span>Receita de Vendas</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700">
            {formatCurrency(totalRevenue, settings.currency)}
          </div>
          <div className="mt-1 text-xs text-stone-500">{sales.length} venda(s) registada(s)</div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium uppercase">
            <span>Investimento / Custos</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-stone-900">
            {formatCurrency(totalPurchases + totalHealthCost, settings.currency)}
          </div>
          <div className="mt-1 text-xs text-stone-500">
            Pintos, rações A1/A2, vacinas e insumos
          </div>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium uppercase">
            <span>Resultado Acumulado</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              netBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatCurrency(netBalance, settings.currency)}
          </div>
          <div className="mt-1 text-xs text-stone-500">Inclui lotes em curso</div>
        </div>
      </div>

      {/* Active Flocks + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-stone-900">Lotes Ativos & Crescimento</h3>
            <button
              onClick={() => onNavigate('lotes')}
              className="text-xs font-medium text-amber-700 hover:underline cursor-pointer"
            >
              Gerir Lotes →
            </button>
          </div>

          {activeFlocks.length === 0 ? (
            <div className="text-sm text-stone-500 py-6 text-center">
              Nenhum lote ativo no momento. Crie um novo lote após preparar a capoeira.
            </div>
          ) : (
            <div className="space-y-3">
              {activeFlocks.map((f) => {
                const coop = coops.find((c) => c.id === f.coopId);
                const m = computeFlockMetrics(f, growthLogs);
                const age = getFlockAgeDays(f);
                const progress = Math.min(100, Math.round((age / f.targetSlaughterDays) * 100));

                return (
                  <div
                    key={f.id}
                    className="border border-stone-200 rounded-lg p-4 bg-stone-50/60 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-stone-900">{f.code}</span>
                        <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                          {f.lineage}
                        </span>
                        <span className="ml-2 text-xs text-stone-500">{coop?.name}</span>
                      </div>
                      <span className="text-xs font-medium text-stone-700">
                        Dia {age} de {f.targetSlaughterDays}
                      </span>
                    </div>

                    <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 rounded-full"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                      <div>
                        <span className="text-stone-500">Aves Vivas:</span>{' '}
                        <strong className="text-stone-900">
                          {f.currentCount} / {f.initialCount}
                        </strong>
                      </div>
                      <div>
                        <span className="text-stone-500">Peso Médio:</span>{' '}
                        <strong className="text-stone-900">{m.latestWeightGrams} g</strong>
                      </div>
                      <div>
                        <span className="text-stone-500">Mortalidade:</span>{' '}
                        <strong className={m.mortalityPct > 5 ? 'text-rose-600' : 'text-stone-900'}>
                          {m.mortalityPct.toFixed(1)}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-stone-500">Conv. Alimentar:</span>{' '}
                        <strong className="text-stone-900">
                          {m.fcr > 0 ? m.fcr.toFixed(2) : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Alerts & Tasks */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                <Syringe className="w-4 h-4 text-amber-600" /> Vacinas & Vitaminas
              </h3>
              <button
                onClick={() => onNavigate('lotes')}
                className="text-xs text-amber-700 hover:underline cursor-pointer"
              >
                Ver tudo
              </button>
            </div>
            {pendingHealth.length === 0 ? (
              <p className="text-xs text-stone-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Todas as aplicações em dia!
              </p>
            ) : (
              <ul className="space-y-2">
                {pendingHealth.slice(0, 4).map((h) => {
                  const flock = flocks.find((f) => f.id === h.flockId);
                  return (
                    <li
                      key={h.id}
                      className="text-xs p-2.5 rounded-lg bg-amber-50 border border-amber-200/70"
                    >
                      <div className="font-medium text-stone-900">{h.name}</div>
                      <div className="text-stone-600 mt-0.5">
                        {flock?.code} • Dia {h.scheduledDay} ({formatDate(h.scheduledDate)})
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" /> Alertas de Stock
              </h3>
              <button
                onClick={() => onNavigate('stock')}
                className="text-xs text-amber-700 hover:underline cursor-pointer"
              >
                Repor
              </button>
            </div>
            {lowStock.length === 0 ? (
              <p className="text-xs text-stone-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Stock suficiente para todos os insumos.
              </p>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((item) => (
                  <li
                    key={item.id}
                    className="text-xs p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex justify-between items-center"
                  >
                    <span className="font-medium text-rose-900">{item.name}</span>
                    <span className="font-semibold text-rose-700">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-stone-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-blue-600" /> Capoeiras
              </h3>
              <button
                onClick={() => onNavigate('capoeiras')}
                className="text-xs text-amber-700 hover:underline cursor-pointer"
              >
                Abrir To-Do
              </button>
            </div>
            <div className="space-y-2">
              {coops.map((c) => {
                const done = c.checklist.filter((t) => t.completed).length;
                const total = c.checklist.length;
                return (
                  <div key={c.id} className="text-xs flex items-center justify-between">
                    <span className="font-medium text-stone-700">{c.name}</span>
                    <span className="text-stone-500">
                      {done}/{total} tarefas ({c.status})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
