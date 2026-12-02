import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bird,
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings as SettingsIcon,
  ShoppingBag,
} from 'lucide-react';
import type { AppState, CurrencyCode } from './types';
import { api } from './api';
import { DashboardPage } from './pages/DashboardPage';
import { CoopsPage } from './pages/CoopsPage';
import { FlocksPage } from './pages/FlocksPage';
import { InventoryPage } from './pages/InventoryPage';
import { ClientsSalesPage } from './pages/ClientsSalesPage';
import { ReportsPage } from './pages/ReportsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Painel Principal', icon: LayoutDashboard },
  { id: 'capoeiras', label: 'Capoeira & To-Do', icon: ClipboardList },
  { id: 'lotes', label: 'Lotes & Crescimento', icon: Bird },
  { id: 'stock', label: 'Aquisições & Stock', icon: Package },
  { id: 'vendas', label: 'Vendas & Clientes', icon: ShoppingBag },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
];

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState('dashboard');
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const data = await api.getState();
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados');
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const handleCurrencyChange = async (currency: CurrencyCode) => {
    await api.updateSettings({ currency });
    await loadState();
  };

  const handleFarmNameChange = async (farmName: string) => {
    await api.updateSettings({ farmName });
    await loadState();
  };

  const handleReset = async (withSeed: boolean) => {
    await api.resetDb(withSeed);
    setShowSettings(false);
    await loadState();
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-stone-50">
        <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md text-center space-y-3">
          <h1 className="font-bold text-rose-700 text-lg">Erro de Ligação</h1>
          <p className="text-sm text-stone-600">{error}</p>
          <button
            onClick={loadState}
            className="px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500 text-sm">
        A carregar AviGestão...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-stone-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-stone-900 text-stone-100 flex flex-col shrink-0">
        <div className="p-5 border-b border-stone-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-600 flex items-center justify-center text-white font-bold">
            <Bird className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base leading-tight truncate">AviGestão</h1>
            <p className="text-xs text-stone-400 truncate">{state.settings.farmName}</p>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition ${
                  active
                    ? 'bg-amber-600 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-stone-800 hidden md:block">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-stone-300 hover:bg-stone-800 cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" /> Configurações da Granja
          </button>

          {showSettings && (
            <div className="mt-2 p-3 rounded-lg bg-stone-800 space-y-3 text-xs">
              <div>
                <label className="block text-stone-400 mb-1">Nome da Granja</label>
                <input
                  type="text"
                  defaultValue={state.settings.farmName}
                  onBlur={(e) => handleFarmNameChange(e.target.value)}
                  className="w-full px-2 py-1.5 rounded bg-stone-900 border border-stone-700 text-white"
                />
              </div>
              <div>
                <label className="block text-stone-400 mb-1">Moeda</label>
                <select
                  value={state.settings.currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full px-2 py-1.5 rounded bg-stone-900 border border-stone-700 text-white"
                >
                  <option value="MT">MT (Metical)</option>
                  <option value="Kz">Kz (Kwanza)</option>
                  <option value="€">€ (Euro)</option>
                  <option value="R$">R$ (Real)</option>
                  <option value="$">$ (Dólar)</option>
                </select>
              </div>
              <div className="pt-2 border-t border-stone-700 flex flex-col gap-1.5">
                <button
                  onClick={() => handleReset(true)}
                  className="w-full py-1.5 rounded bg-stone-700 hover:bg-stone-600 text-white cursor-pointer"
                >
                  Repor Dados Exemplo
                </button>
                <button
                  onClick={() => handleReset(false)}
                  className="w-full py-1.5 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-100 cursor-pointer"
                >
                  Limpar Tudo (Começar do Zero)
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {tab === 'dashboard' && <DashboardPage state={state} onNavigate={setTab} />}
        {tab === 'capoeiras' && <CoopsPage state={state} onRefresh={loadState} />}
        {tab === 'lotes' && (
          <FlocksPage state={state} onRefresh={loadState} onNavigate={setTab} />
        )}
        {tab === 'stock' && <InventoryPage state={state} onRefresh={loadState} />}
        {tab === 'vendas' && <ClientsSalesPage state={state} onRefresh={loadState} />}
        {tab === 'relatorios' && <ReportsPage state={state} />}
      </main>
    </div>
  );
}

export default App;
