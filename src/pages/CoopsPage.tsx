import { useState } from 'react';
import {
  CheckSquare,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Warehouse,
} from 'lucide-react';
import type { AppState, Coop, TodoCategory } from '../types';
import { api } from '../api';
import { formatDate } from '../utils/format';

interface Props {
  state: AppState;
  onRefresh: () => Promise<void>;
}

const CATEGORY_LABELS: Record<TodoCategory, { label: string; color: string }> = {
  limpeza: { label: 'Limpeza', color: 'bg-sky-100 text-sky-800' },
  fumigacao: { label: 'Fumigação', color: 'bg-purple-100 text-purple-800' },
  cama: { label: 'Cama', color: 'bg-amber-100 text-amber-800' },
  equipamento: { label: 'Equipamento', color: 'bg-stone-200 text-stone-800' },
  sanitario: { label: 'Vazio Sanitário', color: 'bg-emerald-100 text-emerald-800' },
};

export function CoopsPage({ state, onRefresh }: Props) {
  const [selectedId, setSelectedId] = useState<string>(state.coops[0]?.id || '');
  const [showNewCoop, setShowNewCoop] = useState(false);
  const [newCoopName, setNewCoopName] = useState('');
  const [newCoopCap, setNewCoopCap] = useState('500');

  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoCat, setNewTodoCat] = useState<TodoCategory>('limpeza');

  const coop: Coop | undefined =
    state.coops.find((c) => c.id === selectedId) || state.coops[0];

  const handleCreateCoop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoopName.trim()) return;
    const created = (await api.createCoop({
      name: newCoopName.trim(),
      capacity: Number(newCoopCap) || 500,
    })) as Coop;
    setNewCoopName('');
    setShowNewCoop(false);
    await onRefresh();
    setSelectedId(created.id);
  };

  const handleToggleTodo = async (todoId: string, completed: boolean) => {
    if (!coop) return;
    await api.toggleCoopTodo(coop.id, todoId, completed);
    await onRefresh();
  };

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coop || !newTodoTitle.trim()) return;
    await api.addCoopTodo(coop.id, {
      title: newTodoTitle.trim(),
      category: newTodoCat,
    });
    setNewTodoTitle('');
    await onRefresh();
  };

  const handleDeleteTodo = async (todoId: string) => {
    if (!coop) return;
    await api.deleteCoopTodo(coop.id, todoId);
    await onRefresh();
  };

  const handleResetChecklist = async () => {
    if (!coop) return;
    await api.resetCoopChecklist(coop.id);
    await onRefresh();
  };

  const handleUpdateBedding = async (beddingType: 'serradura' | 'casca_arroz') => {
    if (!coop) return;
    await api.updateCoop(coop.id, { beddingType });
    await onRefresh();
  };

  const handleUpdateCoopDetails = async (patch: Partial<Coop>) => {
    if (!coop) return;
    await api.updateCoop(coop.id, patch);
    await onRefresh();
  };

  const completedCount = coop ? coop.checklist.filter((t) => t.completed).length : 0;
  const totalCount = coop ? coop.checklist.length : 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#005c2e]">Gestão da Capoeira & To-Do</h2>
          <p className="text-sm text-stone-500">
            Preparação sanitária, limpeza, fumigação e escolha da cama (serradura de madeira ou casca de arroz).
          </p>
        </div>
        <button
          onClick={() => setShowNewCoop(!showNewCoop)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#fcd116]" /> Nova Capoeira
        </button>
      </div>

      {showNewCoop && (
        <form
          onSubmit={handleCreateCoop}
          className="bg-white border border-stone-200 rounded-xl p-4 flex flex-wrap items-end gap-3 shadow-xs"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-stone-600 mb-1">Nome da Capoeira</label>
            <input
              type="text"
              required
              value={newCoopName}
              onChange={(e) => setNewCoopName(e.target.value)}
              placeholder="Ex: Capoeira 3 — Norte"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <div className="w-40">
            <label className="block text-xs font-medium text-stone-600 mb-1">Capacidade (aves)</label>
            <input
              type="number"
              min={50}
              value={newCoopCap}
              onChange={(e) => setNewCoopCap(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
          >
            Criar Capoeira
          </button>
        </form>
      )}

      {/* Coop Tabs */}
      <div className="flex flex-wrap gap-2">
        {state.coops.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedId(c.id)}
            className={`px-4 py-2.5 rounded-xl border text-sm font-medium flex items-center gap-2 cursor-pointer transition ${
              coop?.id === c.id
                ? 'bg-[#007a3d] text-white border-[#007a3d] shadow-xs'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            <Warehouse className="w-4 h-4" />
            <span>{c.name}</span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full ${
                coop?.id === c.id
                  ? 'bg-amber-700 text-amber-50'
                  : c.status === 'ocupada'
                    ? 'bg-emerald-100 text-emerald-800'
                    : c.status === 'preparacao'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-stone-100 text-stone-600'
              }`}
            >
              {c.status === 'ocupada' ? 'Ocupada' : c.status === 'preparacao' ? 'Em Preparação' : 'Livre'}
            </span>
          </button>
        ))}
      </div>

      {coop && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Coop Config & Bedding */}
          <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-5">
            <div>
              <h3 className="font-semibold text-stone-900 text-lg">{coop.name}</h3>
              <p className="text-xs text-stone-500">Capacidade: {coop.capacity} aves</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1.5">
                Estado da Capoeira
              </label>
              <select
                value={coop.status}
                onChange={(e) =>
                  handleUpdateCoopDetails({ status: e.target.value as Coop['status'] })
                }
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
              >
                <option value="livre">Livre (Disponível)</option>
                <option value="preparacao">Em Preparação (Limpeza / Fumigação)</option>
                <option value="ocupada">Ocupada (Com Lote Ativo)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1.5">
                Material da Cama
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateBedding('serradura')}
                  className={`p-3 rounded-lg border text-left text-xs font-medium cursor-pointer transition ${
                    coop.beddingType === 'serradura'
                      ? 'border-amber-600 bg-amber-50 text-amber-900'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  🪵 Serradura de Madeira
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateBedding('casca_arroz')}
                  className={`p-3 rounded-lg border text-left text-xs font-medium cursor-pointer transition ${
                    coop.beddingType === 'casca_arroz'
                      ? 'border-amber-600 bg-amber-50 text-amber-900'
                      : 'border-stone-200 hover:bg-stone-50 text-stone-700'
                  }`}
                >
                  🌾 Casca de Arroz
                </button>
              </div>
              <input
                type="text"
                value={coop.beddingNotes}
                onChange={(e) => handleUpdateCoopDetails({ beddingNotes: e.target.value })}
                placeholder="Notas da cama (ex: espessura 10cm, seca)"
                className="mt-2 w-full px-3 py-2 border border-stone-200 rounded-lg text-xs"
              />
            </div>

            <div className="pt-2 border-t border-stone-100 text-xs text-stone-600 space-y-1">
              <div className="flex justify-between">
                <span>Última Fumigação:</span>
                <strong className="text-stone-900">{formatDate(coop.lastFumigationDate)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Progresso do Checklist:</span>
                <strong className="text-stone-900">
                  {completedCount}/{totalCount} ({progressPct}%)
                </strong>
              </div>
            </div>

            <button
              onClick={handleResetChecklist}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-stone-300 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reiniciar Checklist p/ Novo Ciclo
            </button>
          </div>

          {/* To-Do Checklist */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold text-[#005c2e] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#007a3d]" /> Lista To-Do de Preparação
                </h3>
                <p className="text-xs text-stone-500">
                  Marque cada etapa concluída antes da entrada dos pintos.
                </p>
              </div>
              <span className="text-sm font-bold text-[#007a3d]">{progressPct}% concluído</span>
            </div>

            <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <ul className="divide-y divide-stone-100">
              {coop.checklist.map((todo) => {
                const cat = CATEGORY_LABELS[todo.category] || CATEGORY_LABELS.limpeza;
                return (
                  <li
                    key={todo.id}
                    className="py-3 flex items-start justify-between gap-3 group"
                  >
                    <button
                      onClick={() => handleToggleTodo(todo.id, !todo.completed)}
                      className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                    >
                      {todo.completed ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-stone-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div
                          className={`text-sm font-medium ${
                            todo.completed ? 'line-through text-stone-400' : 'text-stone-800'
                          }`}
                        >
                          {todo.title}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${cat.color}`}>
                            {cat.label}
                          </span>
                          {todo.completedAt && (
                            <span className="text-[11px] text-stone-400">
                              Concluído em {formatDate(todo.completedAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDeleteTodo(todo.id)}
                      title="Remover tarefa"
                      className="p-1.5 text-stone-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                );
              })}
            </ul>

            <form onSubmit={handleAddTodo} className="pt-3 border-t border-stone-100 flex flex-wrap gap-2">
              <input
                type="text"
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                placeholder="Adicionar nova tarefa à capoeira..."
                className="flex-1 min-w-[200px] px-3 py-2 border border-stone-300 rounded-lg text-sm"
              />
              <select
                value={newTodoCat}
                onChange={(e) => setNewTodoCat(e.target.value as TodoCategory)}
                className="px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
              >
                <option value="limpeza">Limpeza</option>
                <option value="fumigacao">Fumigação</option>
                <option value="cama">Cama</option>
                <option value="equipamento">Equipamento</option>
                <option value="sanitario">Vazio Sanitário</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
              >
                Adicionar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
