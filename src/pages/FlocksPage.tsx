import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Plus,
  Syringe,
  XCircle,
} from 'lucide-react';
import { ChickenIcon } from '../components/ChickenIcon';
import type { AppState, Flock } from '../types';
import { api } from '../api';
import {
  computeFlockMetrics,
  formatCurrency,
  formatDate,
  getFlockAgeDays,
} from '../utils/format';
import { GrowthChart } from '../components/GrowthChart';

interface Props {
  state: AppState;
  onRefresh: () => Promise<void>;
  onNavigate: (tab: string) => void;
}

export function FlocksPage({ state, onRefresh, onNavigate }: Props) {
  const [selectedId, setSelectedId] = useState<string>(
    state.flocks.find((f) => f.status !== 'encerrado')?.id || state.flocks[0]?.id || ''
  );
  const [showNewFlock, setShowNewFlock] = useState(false);

  // New flock form
  const [coopId, setCoopId] = useState(state.coops[0]?.id || '');
  const [lineage, setLineage] = useState('Cobb 500');
  const [initialCount, setInitialCount] = useState('500');
  const [chickUnitCost, setChickUnitCost] = useState('55');
  const [supplier, setSupplier] = useState('Incubadora Nacional');
  const [targetSlaughterDays, setTargetSlaughterDays] = useState('38');
  const [targetWeightGrams, setTargetWeightGrams] = useState('2200');

  // Growth log form
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));
  const [mortality, setMortality] = useState('0');
  const [mortalityCause, setMortalityCause] = useState('');
  const [avgWeightGrams, setAvgWeightGrams] = useState('');
  const [feedType, setFeedType] = useState<'A1' | 'A2'>('A1');
  const [feedKg, setFeedKg] = useState('');
  const [waterLiters, setWaterLiters] = useState('');
  const [logNotes, setLogNotes] = useState('');

  // Health event form
  const [healthType, setHealthType] = useState<'vacina' | 'vitamina'>('vacina');
  const [healthName, setHealthName] = useState('');
  const [healthDay, setHealthDay] = useState('14');
  const [healthDosage, setHealthDosage] = useState('Água de bebida');
  const [healthCost, setHealthCost] = useState('0');

  const flock: Flock | undefined =
    state.flocks.find((f) => f.id === selectedId) || state.flocks[0];

  const handleCreateFlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = (await api.createFlock({
      coopId: coopId || state.coops[0]?.id,
      lineage,
      initialCount: Number(initialCount),
      chickUnitCost: Number(chickUnitCost),
      supplier,
      targetSlaughterDays: Number(targetSlaughterDays),
      targetWeightGrams: Number(targetWeightGrams),
    })) as Flock;
    setShowNewFlock(false);
    await onRefresh();
    setSelectedId(created.id);
  };

  const handleAddGrowthLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flock) return;
    await api.createGrowthLog({
      flockId: flock.id,
      date: logDate,
      mortality: Number(mortality) || 0,
      mortalityCause,
      avgWeightGrams: Number(avgWeightGrams) || 0,
      feedType,
      feedKg: Number(feedKg) || 0,
      waterLiters: Number(waterLiters) || 0,
      notes: logNotes,
    });
    setMortality('0');
    setMortalityCause('');
    setAvgWeightGrams('');
    setFeedKg('');
    setWaterLiters('');
    setLogNotes('');
    await onRefresh();
  };

  const handleAddHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flock || !healthName.trim()) return;
    const d = new Date(flock.entryDate);
    d.setDate(d.getDate() + Math.max(0, Number(healthDay) - 1));
    await api.createHealthEvent({
      flockId: flock.id,
      type: healthType,
      name: healthName.trim(),
      scheduledDay: Number(healthDay) || 1,
      scheduledDate: d.toISOString().slice(0, 10),
      dosage: healthDosage,
      cost: Number(healthCost) || 0,
      status: 'pendente',
    });
    setHealthName('');
    setHealthCost('0');
    await onRefresh();
  };

  const handleMarkHealthApplied = async (id: string) => {
    await api.updateHealthEvent(id, { status: 'aplicada' });
    await onRefresh();
  };

  const handleCloseFlock = async () => {
    if (!flock) return;
    await api.updateFlock(flock.id, {
      status: 'encerrado',
      closedDate: new Date().toISOString().slice(0, 10),
    });
    await onRefresh();
  };

  const metrics = flock ? computeFlockMetrics(flock, state.growthLogs) : null;
  const flockHealth = flock
    ? state.healthEvents
        .filter((h) => h.flockId === flock.id)
        .sort((a, b) => a.scheduledDay - b.scheduledDay)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#005c2e]">Lotes, Crescimento & Sanidade</h2>
          <p className="text-sm text-stone-500">
            Controlo completo desde a entrada dos pintos até ao abate: peso, mortalidade, ração A1/A2, vacinas e vitaminas.
          </p>
        </div>
        <button
          onClick={() => setShowNewFlock(!showNewFlock)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#fcd116]" /> Entrada de Novo Lote
        </button>
      </div>

      {showNewFlock && (
        <form
          onSubmit={handleCreateFlock}
          className="bg-white border border-stone-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 shadow-xs"
        >
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Capoeira</label>
            <select
              value={coopId}
              onChange={(e) => setCoopId(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
            >
              {state.coops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Linhagem</label>
            <input
              type="text"
              value={lineage}
              onChange={(e) => setLineage(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Qtd. de Pintos</label>
            <input
              type="number"
              required
              min={1}
              value={initialCount}
              onChange={(e) => setInitialCount(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Custo Unitário ({state.settings.currency})
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={chickUnitCost}
              onChange={(e) => setChickUnitCost(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Fornecedor / Incubadora</label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Meta Abate (dias)</label>
            <input
              type="number"
              min={21}
              value={targetSlaughterDays}
              onChange={(e) => setTargetSlaughterDays(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Peso Alvo (g)</label>
            <input
              type="number"
              min={500}
              value={targetWeightGrams}
              onChange={(e) => setTargetWeightGrams(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
            >
              Registar Entrada
            </button>
          </div>
        </form>
      )}

      {/* Flock selector */}
      <div className="flex flex-wrap gap-2">
        {state.flocks.map((f) => (
          <button
            key={f.id}
            onClick={() => setSelectedId(f.id)}
            className={`px-4 py-2 rounded-xl border text-sm font-medium flex items-center gap-2 cursor-pointer ${
              flock?.id === f.id
                ? 'bg-[#007a3d] text-white border-[#007a3d]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <ChickenIcon className="w-4 h-4" />
            <span>{f.code}</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full ${
                flock?.id === f.id
                  ? 'bg-amber-700 text-amber-50'
                  : f.status === 'ativo'
                    ? 'bg-emerald-100 text-emerald-800'
                    : f.status === 'em_abate'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-stone-200 text-stone-700'
              }`}
            >
              {f.status === 'ativo' ? 'Ativo' : f.status === 'em_abate' ? 'Em Abate' : 'Encerrado'}
            </span>
          </button>
        ))}
      </div>

      {flock && metrics && (
        <div className="space-y-6">
          {/* Flock KPIs */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-lg font-bold text-stone-900">
                  {flock.code} — {flock.lineage}
                </h3>
                <p className="text-xs text-stone-500">
                  Entrada: {formatDate(flock.entryDate)} • Idade: {getFlockAgeDays(flock)} dias • Meta:{' '}
                  {flock.targetSlaughterDays} dias ({flock.targetWeightGrams}g)
                </p>
              </div>
              {flock.status !== 'encerrado' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => onNavigate('vendas')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 cursor-pointer"
                  >
                    Registar Abate / Venda
                  </button>
                  <button
                    onClick={handleCloseFlock}
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Encerrar Lote
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-4 text-sm">
              <div>
                <div className="text-xs text-stone-500">Aves Vivas</div>
                <div className="font-bold text-stone-900">
                  {flock.currentCount} / {flock.initialCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500">Mortalidade</div>
                <div className="font-bold text-rose-700">
                  {metrics.totalMortality} ({metrics.mortalityPct.toFixed(1)}%)
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500">Peso Médio Atual</div>
                <div className="font-bold text-stone-900">{metrics.latestWeightGrams} g</div>
              </div>
              <div>
                <div className="text-xs text-stone-500">Ração A1 (Inicial)</div>
                <div className="font-bold text-stone-900">{metrics.feedA1Kg} kg</div>
              </div>
              <div>
                <div className="text-xs text-stone-500">Ração A2 (Crescimento)</div>
                <div className="font-bold text-stone-900">{metrics.feedA2Kg} kg</div>
              </div>
              <div>
                <div className="text-xs text-stone-500">Conv. Alimentar (CA)</div>
                <div className="font-bold text-amber-700">
                  {metrics.fcr > 0 ? metrics.fcr.toFixed(2) : '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Growth Chart + Log Form */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
              <h3 className="font-semibold text-[#005c2e] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#007a3d]" /> Curva de Crescimento (g)
              </h3>
              <GrowthChart
                logs={metrics.flockLogs}
                targetWeightGrams={flock.targetWeightGrams}
              />

              {/* Recent Growth Logs */}
              <div className="pt-3 border-t border-stone-100 overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-stone-500 border-b border-stone-200">
                    <tr>
                      <th className="py-2 pr-3">Data (Dia)</th>
                      <th className="py-2 pr-3">Peso Médio</th>
                      <th className="py-2 pr-3">Mortalidade</th>
                      <th className="py-2 pr-3">Ração</th>
                      <th className="py-2">Notas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {[...metrics.flockLogs].reverse().map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3 font-medium">
                          {formatDate(l.date)} (D{l.dayOfLife})
                        </td>
                        <td className="py-2 pr-3">
                          {l.avgWeightGrams > 0 ? `${l.avgWeightGrams} g` : '—'}
                        </td>
                        <td className="py-2 pr-3 text-rose-700">
                          {l.mortality > 0 ? `${l.mortality} (${l.mortalityCause || '—'})` : '0'}
                        </td>
                        <td className="py-2 pr-3">
                          {l.feedKg} kg ({l.feedType})
                        </td>
                        <td className="py-2 text-stone-500">{l.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Log Form */}
            <form
              onSubmit={handleAddGrowthLog}
              className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="font-semibold text-[#005c2e]">Registo Diário / Amostragem</h3>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Data</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Peso Médio (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={avgWeightGrams}
                    onChange={(e) => setAvgWeightGrams(e.target.value)}
                    placeholder="Ex: 1250"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Mortalidade (aves)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={mortality}
                    onChange={(e) => setMortality(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              {Number(mortality) > 0 && (
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Causa da Mortalidade
                  </label>
                  <input
                    type="text"
                    value={mortalityCause}
                    onChange={(e) => setMortalityCause(e.target.value)}
                    placeholder="Ex: Calor, ascite, refugo"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">Tipo Ração</label>
                  <select
                    value={feedType}
                    onChange={(e) => setFeedType(e.target.value as 'A1' | 'A2')}
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                  >
                    <option value="A1">Ração A1 (Inicial)</option>
                    <option value="A2">Ração A2 (Cresc.)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 mb-1">
                    Consumo (kg)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={feedKg}
                    onChange={(e) => setFeedKg(e.target.value)}
                    placeholder="Ex: 85"
                    className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Água Consumida (L)
                </label>
                <input
                  type="number"
                  min={0}
                  value={waterLiters}
                  onChange={(e) => setWaterLiters(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Observações</label>
                <input
                  type="text"
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Temperatura, comportamento..."
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
              >
                Guardar Registo
              </button>
            </form>
          </div>

          {/* Plano Sanitário (Vacinas & Vitaminas) */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
            <h3 className="font-semibold text-[#005c2e] flex items-center gap-2">
              <Syringe className="w-4 h-4 text-[#007a3d]" /> Plano de Vacinas & Vitaminas
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {flockHealth.map((h) => (
                <div
                  key={h.id}
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                    h.status === 'aplicada'
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : 'bg-amber-50/70 border-amber-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                          h.type === 'vacina'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {h.type}
                      </span>
                      <span className="text-sm font-semibold text-stone-900">{h.name}</span>
                    </div>
                    <div className="text-xs text-stone-600 mt-1">
                      Dia {h.scheduledDay} ({formatDate(h.scheduledDate)}) • {h.dosage}
                      {h.cost > 0 && ` • ${formatCurrency(h.cost, state.settings.currency)}`}
                    </div>
                  </div>
                  {h.status === 'aplicada' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" /> Aplicada
                    </span>
                  ) : (
                    <button
                      onClick={() => handleMarkHealthApplied(h.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#007a3d] text-white text-xs font-medium hover:bg-[#005c2e] shrink-0 cursor-pointer"
                    >
                      Marcar Aplicada
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddHealth}
              className="pt-3 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-5 gap-2"
            >
              <select
                value={healthType}
                onChange={(e) => setHealthType(e.target.value as 'vacina' | 'vitamina')}
                className="px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
              >
                <option value="vacina">Vacina</option>
                <option value="vitamina">Vitamina</option>
              </select>
              <input
                type="text"
                required
                value={healthName}
                onChange={(e) => setHealthName(e.target.value)}
                placeholder="Nome (ex: Vitamina AD3E)"
                className="sm:col-span-2 px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <input
                type="number"
                min={1}
                value={healthDay}
                onChange={(e) => setHealthDay(e.target.value)}
                placeholder="Dia"
                className="px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
              >
                + Agendar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
