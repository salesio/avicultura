import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  Cloud,
  CloudOff,
  LayoutDashboard,
  LogOut,
  Package,
  Settings as SettingsIcon,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import type { AppState, CurrencyCode } from './types';
import { api, setFirebaseSyncActive } from './api';
import { auth, googleProvider } from './firebase';
import { readLocalState, registerStateWriteHook } from './utils/localStore';
import {
  getSharedFarmId,
  pushStateToFirestore,
  setSharedFarmId,
  subscribeToFarm,
} from './utils/firestoreSync';
import { ChickenIcon } from './components/ChickenIcon';
import { DashboardPage } from './pages/DashboardPage';
import { CoopsPage } from './pages/CoopsPage';
import { FlocksPage } from './pages/FlocksPage';
import { InventoryPage } from './pages/InventoryPage';
import { ClientsSalesPage } from './pages/ClientsSalesPage';
import { ReportsPage } from './pages/ReportsPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Início', fullLabel: 'Painel Principal', icon: LayoutDashboard },
  { id: 'capoeiras', label: 'Capoeira', fullLabel: 'Capoeira & To-Do', icon: ClipboardList },
  { id: 'lotes', label: 'Lotes', fullLabel: 'Lotes & Crescimento', icon: ChickenIcon },
  { id: 'stock', label: 'Stock', fullLabel: 'Aquisições & Stock', icon: Package },
  { id: 'vendas', label: 'Vendas', fullLabel: 'Vendas & Clientes', icon: ShoppingBag },
  { id: 'relatorios', label: 'Relatórios', fullLabel: 'Relatórios', icon: BarChart3 },
];

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [tab, setTab] = useState('dashboard');
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [offlineGuest, setOfflineGuest] = useState(
    () => localStorage.getItem('avigestao_offline_guest') === '1'
  );
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [sharedFarmInput, setSharedFarmInput] = useState('');

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          setFirebaseSyncActive(true);
          localStorage.removeItem('avigestao_offline_guest');
          setOfflineGuest(false);
        }
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Falha na autenticação Google';
        setAuthError(msg);
      });

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        setFirebaseSyncActive(true);
        setSharedFarmInput(getSharedFarmId(u.uid));
      }
    });
    return () => unsubAuth();
  }, []);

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
    if (!authReady) return;
    if (user) {
      // Show cached local data immediately so UI never blocks on slow mobile network
      setState((prev) => prev || readLocalState());
      const farmId = getSharedFarmId(user.uid);
      let unsubFarm: (() => void) | undefined;
      registerStateWriteHook((nextState) => {
        pushStateToFirestore(farmId, nextState).catch(() => {});
      });
      subscribeToFarm(farmId, (remoteState) => {
        setState(remoteState);
        setError(null);
      })
        .then((unsub) => {
          unsubFarm = unsub;
        })
        .catch(() => {
          loadState();
        });
      return () => {
        registerStateWriteHook(null);
        if (unsubFarm) unsubFarm();
      };
    } else if (offlineGuest) {
      registerStateWriteHook(null);
      loadState();
    }
  }, [authReady, user, offlineGuest, loadState]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        setUser(cred.user);
        setFirebaseSyncActive(true);
        localStorage.removeItem('avigestao_offline_guest');
        setOfflineGuest(false);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirErr) {
          setAuthError(
            redirErr instanceof Error ? redirErr.message : 'Erro ao redirecionar para Google'
          );
        }
      } else if (code !== 'auth/popup-closed-by-user') {
        setAuthError(
          err instanceof Error ? err.message : `Erro ao entrar (${code || 'desconhecido'})`
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const cred = isRegisterMode
        ? await createUserWithEmailAndPassword(auth, emailInput.trim(), passwordInput)
        : await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      if (cred.user) {
        setUser(cred.user);
        setFirebaseSyncActive(true);
        localStorage.removeItem('avigestao_offline_guest');
        setOfflineGuest(false);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        setAuthError('Email ou palavra-passe incorretos.');
      } else if (code === 'auth/email-already-in-use') {
        setAuthError('Este email já tem conta. Clique em "Já tenho conta".');
      } else if (code === 'auth/weak-password') {
        setAuthError('A palavra-passe deve ter pelo menos 6 caracteres.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Erro ao autenticar');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContinueOffline = () => {
    localStorage.setItem('avigestao_offline_guest', '1');
    setOfflineGuest(true);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setShowSettings(false);
    setState(null);
  };

  const handleSaveSharedFarm = () => {
    if (!user) return;
    setSharedFarmId(sharedFarmInput === user.uid ? null : sharedFarmInput);
    window.location.reload();
  };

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

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#005c2e] text-white text-sm font-medium">
        A iniciar AviGestão...
      </div>
    );
  }

  // Login Screen when not signed in and not offline guest
  if (!user && !offlineGuest) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#007a3d] to-[#005c2e] flex items-center justify-center p-5">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#fcd116] text-[#005c2e] flex items-center justify-center shadow-sm">
            <ChickenIcon className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#005c2e]">AviGestão</h1>
            <p className="text-xs text-stone-500 mt-1">
              Gestão completa de avicultura de corte • Sincronizado na nuvem com Firebase
            </p>
          </div>

          {authError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 text-left">
              {authError}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={authLoading}
            className="w-full py-3 px-4 rounded-xl bg-[#007a3d] hover:bg-[#005c2e] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm cursor-pointer transition"
          >
            <svg className="w-4.5 h-4.5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            {authLoading ? 'A autenticar...' : 'Entrar com Google'}
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-stone-200" />
            <span className="shrink mx-3 text-[11px] text-stone-400">ou com email</span>
            <div className="flex-grow border-t border-stone-200" />
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-2.5 text-left">
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Seu email"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Palavra-passe (mín. 6)"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl bg-[#fcd116] hover:bg-[#eab308] text-[#004d25] font-bold text-sm cursor-pointer transition"
            >
              {isRegisterMode ? 'Criar Conta & Entrar' : 'Entrar com Email'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(!isRegisterMode);
                setAuthError(null);
              }}
              className="w-full text-center text-xs text-[#007a3d] font-medium hover:underline cursor-pointer"
            >
              {isRegisterMode ? 'Já tenho conta (Entrar)' : 'Não tem conta? Criar conta rápida'}
            </button>
          </form>

          <button
            onClick={handleContinueOffline}
            className="text-xs font-medium text-stone-500 hover:text-[#007a3d] underline cursor-pointer"
          >
            Continuar offline (guardar só neste telemóvel)
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f4f7f4]">
        <div className="bg-white border border-rose-200 rounded-xl p-6 max-w-md text-center space-y-3">
          <h1 className="font-bold text-rose-700 text-lg">Erro de Ligação</h1>
          <p className="text-sm text-stone-600">{error}</p>
          <button
            onClick={loadState}
            className="px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      </div>
    );
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f7f4] text-[#007a3d] text-sm font-medium">
        A sincronizar dados da granja...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#f4f7f4]">
      {/* Mobile Top Header (Tmcel Green + Yellow) */}
      <header className="md:hidden sticky top-0 z-30 bg-[#007a3d] text-white px-4 py-2.5 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#fcd116] text-[#005c2e] flex items-center justify-center shrink-0 shadow-xs">
            <ChickenIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm leading-tight truncate flex items-center gap-1.5">
              AviGestão
              {user && (
                <span title={isOnline ? 'Sincronizado Firebase' : 'Offline (cache local)'}>
                  {isOnline ? (
                    <Cloud className="w-3.5 h-3.5 text-[#fcd116]" />
                  ) : (
                    <CloudOff className="w-3.5 h-3.5 text-amber-200" />
                  )}
                </span>
              )}
            </h1>
            <p className="text-[11px] text-emerald-100 truncate">{state.settings.farmName}</p>
          </div>
        </div>
        <button
          onClick={() => setShowSettings(true)}
          aria-label="Configurações"
          className="p-2 rounded-lg bg-[#005c2e]/70 text-[#fcd116] hover:bg-[#005c2e] cursor-pointer"
        >
          <SettingsIcon className="w-4 h-4" />
        </button>
      </header>

      {/* Desktop Sidebar (Tmcel Green + Yellow) */}
      <aside className="hidden md:flex w-64 bg-[#005c2e] text-white flex-col shrink-0">
        <div className="p-5 border-b border-emerald-800/60 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#fcd116] flex items-center justify-center text-[#005c2e] font-bold">
            <ChickenIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base leading-tight truncate">AviGestão</h1>
            <p className="text-xs text-emerald-200 truncate">{state.settings.farmName}</p>
          </div>
        </div>

        <nav className="p-3 flex flex-col gap-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition ${
                  active
                    ? 'bg-[#fcd116] text-[#004d25] shadow-xs'
                    : 'text-emerald-100 hover:bg-[#007a3d] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.fullLabel}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-emerald-800/60 space-y-1">
          {user && (
            <div className="px-3 py-1.5 text-[11px] text-emerald-200 flex items-center gap-2 truncate">
              {isOnline ? (
                <Cloud className="w-3.5 h-3.5 text-[#fcd116] shrink-0" />
              ) : (
                <CloudOff className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              )}
              <span className="truncate">{user.email}</span>
            </div>
          )}
          <button
            onClick={() => setShowSettings(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-emerald-100 hover:bg-[#007a3d] cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4 text-[#fcd116]" /> Configurações da Granja
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-3 py-3 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
        {tab === 'dashboard' && <DashboardPage state={state} onNavigate={setTab} />}
        {tab === 'capoeiras' && <CoopsPage state={state} onRefresh={loadState} />}
        {tab === 'lotes' && (
          <FlocksPage state={state} onRefresh={loadState} onNavigate={setTab} />
        )}
        {tab === 'stock' && <InventoryPage state={state} onRefresh={loadState} />}
        {tab === 'vendas' && <ClientsSalesPage state={state} onRefresh={loadState} />}
        {tab === 'relatorios' && <ReportsPage state={state} />}
      </main>

      {/* Mobile Fixed Bottom Footer Navigation (Main Icons) */}
      <footer className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#007a3d] border-t border-white/25 shadow-[0_-4px_16px_rgba(0,0,0,0.12)] pb-safe">
        <nav className="grid grid-cols-6 items-stretch divide-x divide-white/30">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center py-2 transition cursor-pointer ${
                  active
                    ? 'text-[#fcd116] bg-[#005c2e]/70'
                    : 'text-white hover:text-[#fcd116]'
                }`}
              >
                <Icon className="w-4.5 h-4.5" />
                <span
                  className={`text-[10px] mt-1 leading-none ${
                    active ? 'font-bold text-[#fcd116]' : 'font-medium text-white'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </footer>

      {/* Settings Modal (Mobile & Desktop) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-stone-900 flex items-center gap-2">
                <SettingsIcon className="w-4 h-4 text-[#007a3d]" /> Configurações da Granja
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {user ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#005c2e] truncate">
                        {user.displayName || 'Conta Google'}
                      </div>
                      <div className="text-[11px] text-stone-600 truncate">{user.email}</div>
                    </div>
                    <button
                      onClick={handleLogout}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sair
                    </button>
                  </div>
                  <div className="pt-2 border-t border-emerald-200/70">
                    <label className="block text-[11px] font-medium text-[#005c2e] mb-1">
                      ID da Granja (partilhe com a ajudante para sincronizar)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={sharedFarmInput}
                        onChange={(e) => setSharedFarmInput(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-mono"
                      />
                      <button
                        onClick={handleSaveSharedFarm}
                        className="px-3 py-1.5 rounded-lg bg-[#007a3d] text-white text-xs font-medium cursor-pointer"
                      >
                        Ligar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleGoogleLogin}
                  className="w-full py-2 rounded-lg bg-[#007a3d] text-white text-xs font-semibold hover:bg-[#005c2e] cursor-pointer"
                >
                  Entrar com Google para sincronizar na nuvem
                </button>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Nome da Granja
                </label>
                <input
                  type="text"
                  defaultValue={state.settings.farmName}
                  onBlur={(e) => handleFarmNameChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Moeda</label>
                <select
                  value={state.settings.currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white"
                >
                  <option value="MT">MT (Metical)</option>
                  <option value="Kz">Kz (Kwanza)</option>
                  <option value="€">€ (Euro)</option>
                  <option value="R$">R$ (Real)</option>
                  <option value="$">$ (Dólar)</option>
                </select>
              </div>
              <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
                <button
                  onClick={() => handleReset(true)}
                  className="w-full py-2 rounded-lg bg-[#007a3d] text-white font-medium hover:bg-[#005c2e] cursor-pointer"
                >
                  Repor Dados Exemplo
                </button>
                <button
                  onClick={() => handleReset(false)}
                  className="w-full py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-medium hover:bg-rose-100 cursor-pointer"
                >
                  Limpar Tudo (Começar do Zero)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
