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
import { CustomSelect } from '../components/CustomSelect';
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

const PRESET_TASKS: Array<{ title: string; category: TodoCategory }> = [
  { title: 'Remoção total da cama anterior e resíduos', category: 'limpeza' },
  { title: 'Lavagem com água sob pressão e detergente neutro', category: 'limpeza' },
  { title: 'Desinfecção de paredes, cortinas, teto e piso', category: 'limpeza' },
  { title: 'Fumigação da capoeira (vedar cortinas 24h)', category: 'fumigacao' },
  { title: 'Cumprimento do vazio sanitário (7 a 14 dias)', category: 'sanitario' },
  { title: 'Distribuição da cama (serradura ou casca de arroz, 8–10 cm)', category: 'cama' },
  { title: 'Desinfecção e montagem de bebedouros e comedouros', category: 'equipamento' },
  { title: 'Teste de aquecimento / campânulas 24h antes da entrada', category: 'equipamento' },
  { title: 'Controlo de pragas e roedores à volta da capoeira', category: 'sanitario' },
  { title: 'Verificação de cortinas, lâmpadas e ventilação', category: 'equipamento' },
];

export function CoopsPage({ state, onRefresh }: Props) {
  const [selectedId, setSelectedId] = useState<string>(state.coops[0]?.id || '');
  const [showNewCoop, setShowNewCoop] = useState(false);
  const [newCoopName, setNewCoopName] = useState('');
  const [newCoopCap, setNewCoopCap] = useState('500');

  const [selectedPreset, setSelectedPreset] = useState<string>(PRESET_TASKS[0].title);
  const [customTodoTitle, setCustomTodoTitle] = useState('');
  const [newTodoCat, setNewTodoCat] = useState<TodoCategory>(PRESET_TASKS[0].category);
  const [newTodoDate, setNewTodoDate] = useState(new Date().toISOString().slice(0, 10));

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

  const handlePresetChange = (val: string) => {
    setSelectedPreset(val);
    const found = PRESET_TASKS.find((p) => p.title === val);
    if (found) setNewTodoCat(found.category);
  };

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = selectedPreset === '__custom__' ? customTodoTitle.trim() : selectedPreset;
    if (!coop || !title) return;
    await api.addCoopTodo(coop.id, {
      title,
      category: newTodoCat,
      scheduledDate: newTodoDate || null,
    });
    setCustomTodoTitle('');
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
              <CustomSelect
                title="Estado da Capoeira"
                value={coop.status}
                onChange={(v) => handleUpdateCoopDetails({ status: v as Coop['status'] })}
                options={[
                  { value: 'livre', label: 'Livre (Disponível)' },
                  { value: 'preparacao', label: 'Em Preparação (Limpeza / Fumigação)' },
                  { value: 'ocupada', label: 'Ocupada (Com Lote Ativo)' },
                ]}
              />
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

            {coop.checklist.length === 0 ? (
              <div className="py-6 text-center text-xs text-stone-500 border border-dashed border-stone-200 rounded-xl">
                Nenhuma tarefa adicionada. Selecione uma tarefa na lista abaixo e defina a data.
              </div>
            ) : (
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
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${cat.color}`}>
                              {cat.label}
                            </span>
                            {todo.scheduledDate && !todo.completed && (
                              <span className="text-[11px] text-stone-500">
                                Data: {formatDate(todo.scheduledDate)}
                              </span>
                            )}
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
                        className="p-1.5 text-stone-400 hover:text-rose-600 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={handleAddTodo} className="pt-3 border-t border-stone-100 space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Selecionar tarefa da lista (ou criar nova)
                </label>
                <CustomSelect
                  title="Selecionar Tarefa"
                  value={selectedPreset}
                  onChange={handlePresetChange}
                  options={[
                    ...PRESET_TASKS.map((p) => ({ value: p.title, label: p.title })),
                    {
                      value: '__custom__',
                      label: '+ Outra tarefa personalizada (não listada)...',
                    },
                  ]}
                />
              </div>

              {selectedPreset === '__custom__' && (
                <input
                  type="text"
                  required
                  value={customTodoTitle}
                  onChange={(e) => setCustomTodoTitle(e.target.value)}
                  placeholder="Escreva o nome da nova tarefa..."
                  className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
                />
              )}

              <div className="flex flex-wrap gap-2">
                <div className="flex-1 min-w-[140px]">
                  <CustomSelect
                    title="Categoria da Tarefa"
                    value={newTodoCat}
                    onChange={(v) => setNewTodoCat(v as TodoCategory)}
                    options={[
                      { value: 'limpeza', label: 'Limpeza' },
                      { value: 'fumigacao', label: 'Fumigação' },
                      { value: 'cama', label: 'Cama' },
                      { value: 'equipamento', label: 'Equipamento' },
                      { value: 'sanitario', label: 'Vazio Sanitário' },
                    ]}
                  />
                </div>
                <input
                  type="date"
                  value={newTodoDate}
                  onChange={(e) => setNewTodoDate(e.target.value)}
                  className="px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#007a3d] text-white text-sm font-medium hover:bg-[#005c2e] cursor-pointer"
                >
                  Adicionar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
