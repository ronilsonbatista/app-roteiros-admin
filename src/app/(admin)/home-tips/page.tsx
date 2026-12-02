'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  listDestinationTips,
  createDestinationTip,
  updateDestinationTip,
  deleteDestinationTip,
  normalizeDestinationKey,
  DestinationTip,
  DestinationTipSource,
  HOME_TIPS_PER_DESTINATION_MAX,
} from '@/services/destination-tips.service';
import { searchPlaces, PlaceSearchResult } from '@/services/trips.service';

import { PageHeader } from '@/components/admin/page-header';
import { MetricCard } from '@/components/admin/metric-card';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';

import {
  Lightbulb,
  Plus,
  RefreshCw,
  Edit,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Power,
  AlertTriangle,
  Compass,
  Images,
  MapPin,
  Search,
  Sparkles,
  LayoutGrid,
  List,
  Wand2,
} from 'lucide-react';

const SOURCE_LABELS: Record<DestinationTipSource, { label: string; style: string }> = {
  PLACEHOLDER: {
    label: 'Placeholder / Curadoria',
    style: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  ITINERARY_PIN: {
    label: 'Itinerary Pin',
    style: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  GROK: {
    label: 'Grok IA',
    style: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

function extractApiError(err: unknown, fallback: string): { status?: number; message: string } {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { status?: number; data?: { message?: string | string[] } } }).response;
    const raw = response?.data?.message;
    const message = Array.isArray(raw) ? raw.join(', ') : typeof raw === 'string' && raw.trim() ? raw : fallback;
    return { status: response?.status, message };
  }
  return { message: fallback };
}

export default function HomeTipsPage() {
  const [tips, setTips] = useState<DestinationTip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ status?: number; message: string } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  // Filters & view mode
  const [searchQuery, setSearchQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('ALL');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | DestinationTipSource>('ALL');
  const [viewMode, setViewMode] = useState<'grouped' | 'table'>('grouped');

  // Create/Edit sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTip, setEditingTip] = useState<DestinationTip | null>(null);
  const [formDestinationName, setFormDestinationName] = useState('');
  const [formDestinationKey, setFormDestinationKey] = useState('');
  const [autoSyncKey, setAutoSyncKey] = useState(true);
  const [formTitle, setFormTitle] = useState('');
  const [formBody, setFormBody] = useState('');
  const [formSortOrder, setFormSortOrder] = useState(0);
  const [formActive, setFormActive] = useState(true);
  const [formSource, setFormSource] = useState<DestinationTipSource>('PLACEHOLDER');
  const [formProviderPlaceId, setFormProviderPlaceId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Google Places inline search
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  const fetchTips = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await listDestinationTips();
      setTips(data);
    } catch (err: unknown) {
      console.error('Error fetching destination tips:', err);
      setLoadError(extractApiError(err, 'Não foi possível carregar as dicas de destino.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listDestinationTips()
      .then((data) => {
        if (active) setTips(data);
      })
      .catch((err: unknown) => {
        console.error('Error fetching destination tips:', err);
        if (active) setLoadError(extractApiError(err, 'Não foi possível carregar as dicas de destino.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const destinationKeys = useMemo(() => {
    const map = new Map<string, string>();
    for (const tip of tips) {
      if (!map.has(tip.destinationKey)) {
        map.set(tip.destinationKey, tip.destinationName);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'));
  }, [tips]);

  const filteredTips = useMemo(() => {
    return tips
      .filter((tip) => {
        if (destinationFilter !== 'ALL' && tip.destinationKey !== destinationFilter) return false;
        if (activeFilter === 'ACTIVE' && !tip.active) return false;
        if (activeFilter === 'INACTIVE' && tip.active) return false;
        if (sourceFilter !== 'ALL' && tip.source !== sourceFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const match =
            tip.destinationName.toLowerCase().includes(q) ||
            tip.destinationKey.toLowerCase().includes(q) ||
            tip.title.toLowerCase().includes(q) ||
            tip.body.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const keyDiff = a.destinationKey.localeCompare(b.destinationKey);
        if (keyDiff !== 0) return keyDiff;
        return a.sortOrder - b.sortOrder;
      });
  }, [tips, destinationFilter, activeFilter, sourceFilter, searchQuery]);

  const groupedByDestination = useMemo(() => {
    const groups = new Map<
      string,
      { destinationKey: string; destinationName: string; providerPlaceId?: string | null; tips: DestinationTip[] }
    >();
    for (const tip of filteredTips) {
      const existing = groups.get(tip.destinationKey);
      if (existing) {
        existing.tips.push(tip);
        if (!existing.providerPlaceId && tip.providerPlaceId) {
          existing.providerPlaceId = tip.providerPlaceId;
        }
      } else {
        groups.set(tip.destinationKey, {
          destinationKey: tip.destinationKey,
          destinationName: tip.destinationName,
          providerPlaceId: tip.providerPlaceId,
          tips: [tip],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.destinationName.localeCompare(b.destinationName, 'pt-BR')
    );
  }, [filteredTips]);

  const kpis = useMemo(() => {
    const activeTips = tips.filter((t) => t.active);
    const byDest = new Map<string, number>();
    for (const t of activeTips) {
      byDest.set(t.destinationKey, (byDest.get(t.destinationKey) ?? 0) + 1);
    }
    const destinationsWithActiveTips = byDest.size;
    const destinationsComplete = Array.from(byDest.values()).filter(
      (count) => count >= HOME_TIPS_PER_DESTINATION_MAX
    ).length;
    return {
      total: tips.length,
      active: activeTips.length,
      destinationsCount: destinationKeys.length,
      destinationsWithActiveTips,
      destinationsComplete,
    };
  }, [tips, destinationKeys]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setActionFeedback({ type, message });
  };

  const openCreateTip = (prefill?: { destinationName: string; destinationKey: string; providerPlaceId?: string | null }) => {
    setEditingTip(null);
    setFormError(null);
    const destName = prefill?.destinationName || '';
    const destKey = prefill?.destinationKey || '';
    setFormDestinationName(destName);
    setFormDestinationKey(destKey);
    setAutoSyncKey(!destKey);
    setFormTitle('');
    setFormBody('');

    // Suggest next available sortOrder for this destinationKey
    const existingForKey = destKey ? tips.filter((t) => t.destinationKey === destKey) : [];
    const nextOrder =
      existingForKey.length > 0 ? Math.max(...existingForKey.map((t) => t.sortOrder)) + 1 : 0;
    setFormSortOrder(nextOrder);

    setFormActive(true);
    setFormSource('PLACEHOLDER');
    setFormProviderPlaceId(prefill?.providerPlaceId || '');
    setPlaceQuery(destName);
    setPlaceResults([]);
    setSheetOpen(true);
  };

  const openEditTip = (tip: DestinationTip) => {
    setEditingTip(tip);
    setFormError(null);
    setFormDestinationName(tip.destinationName);
    setFormDestinationKey(tip.destinationKey);
    setAutoSyncKey(false);
    setFormTitle(tip.title);
    setFormBody(tip.body);
    setFormSortOrder(tip.sortOrder);
    setFormActive(tip.active);
    setFormSource(tip.source);
    setFormProviderPlaceId(tip.providerPlaceId || '');
    setPlaceQuery(tip.destinationName);
    setPlaceResults([]);
    setSheetOpen(true);
  };

  const handleSearchPlaceId = async () => {
    const query = (placeQuery || formDestinationName).trim();
    if (!query) return;
    setIsSearchingPlaces(true);
    try {
      const results = await searchPlaces(query);
      setPlaceResults(results);
    } catch (err: unknown) {
      setFormError(extractApiError(err, 'Erro ao buscar local no Google Places.').message);
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleSaveTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedDestName = formDestinationName.trim();
    const resolvedKey = (formDestinationKey.trim() || normalizeDestinationKey(trimmedDestName)).toLowerCase();

    if (!trimmedDestName || !resolvedKey) {
      setFormError('Informe o nome do destino e uma chave válida (destinationKey).');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(resolvedKey)) {
      setFormError('destinationKey deve usar apenas letras minúsculas, números e hífen (ex: roma, rio-de-janeiro).');
      return;
    }
    if (!formTitle.trim() || !formBody.trim()) {
      setFormError('Título e conteúdo da dica são obrigatórios.');
      return;
    }
    if (!Number.isInteger(formSortOrder) || formSortOrder < 0) {
      setFormError('Ordem (sortOrder) deve ser um inteiro maior ou igual a 0.');
      return;
    }

    setIsMutating(true);
    try {
      const payload = {
        destinationName: trimmedDestName,
        destinationKey: resolvedKey,
        title: formTitle.trim(),
        body: formBody.trim(),
        sortOrder: Number(formSortOrder),
        active: formActive,
        source: formSource,
        providerPlaceId: formProviderPlaceId.trim() ? formProviderPlaceId.trim() : null,
      };

      if (editingTip) {
        await updateDestinationTip(editingTip.id, payload);
        showFeedback('success', `Dica "${payload.title}" atualizada com sucesso.`);
      } else {
        await createDestinationTip(payload);
        showFeedback('success', `Dica "${payload.title}" criada para ${payload.destinationName}.`);
      }

      setSheetOpen(false);
      await fetchTips();
    } catch (err: unknown) {
      setFormError(extractApiError(err, 'Erro ao salvar dica de destino.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleActive = async (tip: DestinationTip) => {
    setIsMutating(true);
    try {
      await updateDestinationTip(tip.id, { active: !tip.active });
      showFeedback(
        'success',
        !tip.active ? `Dica "${tip.title}" ativada.` : `Dica "${tip.title}" desativada.`
      );
      await fetchTips();
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao alterar status da dica.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleMoveTip = async (groupTips: DestinationTip[], index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= groupTips.length) return;

    const current = groupTips[index];
    const neighbor = groupTips[targetIndex];
    const currentOrder = current.sortOrder;
    const neighborOrder = neighbor.sortOrder;

    setIsMutating(true);
    try {
      try {
        // Attempt direct PATCH first (in case Core swaps automatically)
        await updateDestinationTip(current.id, { sortOrder: neighborOrder });
        // If Core didn't conflict and didn't swap neighbor automatically, ensure neighbor moves to currentOrder
        const refreshed = await listDestinationTips({ destinationKey: current.destinationKey });
        const freshNeighbor = refreshed.find((t) => t.id === neighbor.id);
        if (freshNeighbor && freshNeighbor.sortOrder === neighborOrder) {
          await updateDestinationTip(neighbor.id, { sortOrder: currentOrder });
        }
      } catch (firstErr: unknown) {
        const parsed = extractApiError(firstErr, '');
        if (parsed.status === 409) {
          // Handle unique (destinationKey, sortOrder) constraint via temporary sortOrder swap
          const tempOrder = Math.max(...groupTips.map((t) => t.sortOrder), 0) + 1000;
          await updateDestinationTip(current.id, { sortOrder: tempOrder });
          await updateDestinationTip(neighbor.id, { sortOrder: currentOrder });
          await updateDestinationTip(current.id, { sortOrder: neighborOrder });
        } else {
          throw firstErr;
        }
      }
      showFeedback('success', 'Ordem das dicas atualizada.');
      await fetchTips();
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao reordenar dicas.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteTip = async (tip: DestinationTip) => {
    if (!window.confirm(`Deseja realmente excluir a dica "${tip.title}" (${tip.destinationName})?`)) {
      return;
    }
    setIsMutating(true);
    try {
      await deleteDestinationTip(tip.id);
      showFeedback('success', `Dica "${tip.title}" excluída.`);
      await fetchTips();
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao excluir dica.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || destinationFilter !== 'ALL' || activeFilter !== 'ALL' || sourceFilter !== 'ALL'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setDestinationFilter('ALL');
    setActiveFilter('ALL');
    setSourceFilter('ALL');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="HOME CRM · DICAS PARA VOCÊ"
        title="Dicas de Destino (Destination Tips)"
        subtitle="Curadoria de dicas exibidas na Home paga do app (GET /home/trip e GET /home/tips). Até 3 dicas ativas por destinationKey, ordenadas por sortOrder."
        breadcrumbs={[
          { label: 'Biblioteca de Destinos', href: '/base-trips' },
          { label: 'Dicas de Destino' },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/base-trips">
              <Button variant="outline" size="sm" className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer">
                <Compass className="w-3.5 h-3.5 mr-1.5 text-[#001F5B]" />
                Biblioteca de Destinos
              </Button>
            </Link>
            <Link href="/image-bank">
              <Button variant="outline" size="sm" className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer">
                <Images className="w-3.5 h-3.5 mr-1.5 text-[#001F5B]" />
                Image Bank
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTips}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={() => openCreateTip()}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Nova Dica
            </Button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Total de Dicas" value={kpis.total} subtitle="Cadastradas no catálogo" icon={Lightbulb} />
        <MetricCard
          title="Dicas Ativas"
          value={kpis.active}
          subtitle="Elegíveis para a Home paga"
          icon={CheckCircle2}
          variant="primary"
        />
        <MetricCard
          title="Destinos Cobertos"
          value={kpis.destinationsCount}
          subtitle={`${kpis.destinationsWithActiveTips} com dicas ativas`}
          icon={MapPin}
        />
        <MetricCard
          title="Destinos Completos (3+)"
          value={kpis.destinationsComplete}
          subtitle={`Meta: ${HOME_TIPS_PER_DESTINATION_MAX} ativas por destino`}
          icon={Sparkles}
          variant="accent"
        />
      </div>

      {/* Feedback Banner */}
      {actionFeedback && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-xs border ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{actionFeedback.message}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-[11px] font-bold underline cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Backend pending contract notice */}
      {loadError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              {loadError.status === 404 || loadError.status === 501
                ? 'Endpoint /admin/destination-tips ainda não disponível neste ambiente Core'
                : 'Erro ao carregar dicas de destino'}
            </p>
            <p>{loadError.message}</p>
            {(loadError.status === 404 || loadError.status === 501) && (
              <p className="text-[11px] text-amber-700">
                Esta tela foi implementada contra o contrato planejado{' '}
                <code className="font-mono bg-white px-1 rounded">GET/POST/PATCH/DELETE /admin/destination-tips</code>{' '}
                e passará a funcionar automaticamente assim que o deploy do Core incluir essas rotas.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Buscar por destino, destinationKey, título ou texto da dica..."
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      >
        <select
          value={destinationFilter}
          onChange={(e) => setDestinationFilter(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Todos os Destinos</option>
          {destinationKeys.map(([key, name]) => (
            <option key={key} value={key}>
              {name} ({key})
            </option>
          ))}
        </select>

        <select
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Status: Todos</option>
          <option value="ACTIVE">Somente Ativas</option>
          <option value="INACTIVE">Somente Inativas</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as 'ALL' | DestinationTipSource)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Todas as Origens</option>
          <option value="PLACEHOLDER">Placeholder / Curadoria</option>
          <option value="ITINERARY_PIN">Itinerary Pin</option>
          <option value="GROK">Grok IA</option>
        </select>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('grouped')}
            className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === 'grouped' ? 'bg-white text-[#001F5B] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Por Destino
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-2.5 py-1 text-xs rounded-md font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
              viewMode === 'table' ? 'bg-white text-[#001F5B] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Tabela
          </button>
        </div>
      </FilterBar>

      {/* Main Content */}
      {isLoading ? (
        <Card className="p-12 text-center text-xs text-slate-400 border-slate-200 rounded-xl">
          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
          Carregando dicas de destino...
        </Card>
      ) : filteredTips.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="Nenhuma dica encontrada"
          description={
            hasActiveFilters
              ? 'Nenhuma dica corresponde aos filtros aplicados.'
              : 'Cadastre dicas curadas por destinationKey para exibir na seção "Dicas para você" da Home paga.'
          }
          action={
            hasActiveFilters
              ? { label: 'Limpar Filtros', onClick: resetFilters }
              : { label: 'Criar Primeira Dica', onClick: () => openCreateTip(), icon: Plus }
          }
        />
      ) : viewMode === 'grouped' ? (
        <div className="space-y-5">
          {groupedByDestination.map((group) => {
            const activeCount = group.tips.filter((t) => t.active).length;
            let activeRank = 0;

            return (
              <Card
                key={group.destinationKey}
                className="bg-white border border-slate-200/90 shadow-2xs rounded-xl overflow-hidden"
              >
                <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <MapPin className="w-4 h-4 text-[#FF6A00] shrink-0" />
                    <h2 className="font-bold text-slate-900 text-sm">{group.destinationName}</h2>
                    <span className="font-mono text-[10px] bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded">
                      {group.destinationKey}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        activeCount >= HOME_TIPS_PER_DESTINATION_MAX
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : activeCount > 0
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {activeCount} / {HOME_TIPS_PER_DESTINATION_MAX} ativas na Home
                    </span>
                    {activeCount > HOME_TIPS_PER_DESTINATION_MAX && (
                      <span className="text-[10px] text-amber-700 font-medium">
                        (App exibe apenas as {HOME_TIPS_PER_DESTINATION_MAX} primeiras por sortOrder)
                      </span>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      openCreateTip({
                        destinationName: group.destinationName,
                        destinationKey: group.destinationKey,
                        providerPlaceId: group.providerPlaceId,
                      })
                    }
                    className="text-xs h-8 border-slate-200 text-[#001F5B] hover:bg-[#001F5B] hover:text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Nova Dica em {group.destinationName}
                  </Button>
                </div>

                <CardContent className="p-0 divide-y divide-slate-100">
                  {group.tips.map((tip, index) => {
                    if (tip.active) activeRank += 1;
                    const outsideHomeTop3 = tip.active && activeRank > HOME_TIPS_PER_DESTINATION_MAX;
                    const sourceBadge = SOURCE_LABELS[tip.source] ?? SOURCE_LABELS.PLACEHOLDER;

                    return (
                      <div
                        key={tip.id}
                        className={`p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                          tip.active ? 'hover:bg-slate-50/50' : 'bg-slate-50/40 opacity-75'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded bg-[#001F5B]/10 text-[#001F5B]">
                              #{tip.sortOrder}
                            </span>
                            <h3 className="font-bold text-slate-900 text-xs">{tip.title}</h3>
                            <StatusBadge status={tip.active ? 'ACTIVE' : 'INACTIVE'} />
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${sourceBadge.style}`}>
                              {sourceBadge.label}
                            </span>
                            {outsideHomeTop3 && (
                              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                Fora do top 3
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{tip.body}</p>
                          {tip.providerPlaceId && (
                            <p className="text-[10px] font-mono text-slate-400">
                              Place ID: {tip.providerPlaceId}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isMutating || index === 0}
                            onClick={() => handleMoveTip(group.tips, index, -1)}
                            className="h-7.5 w-7.5 text-slate-500 hover:text-[#001F5B] disabled:opacity-30 cursor-pointer"
                            title="Subir prioridade"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isMutating || index === group.tips.length - 1}
                            onClick={() => handleMoveTip(group.tips, index, 1)}
                            className="h-7.5 w-7.5 text-slate-500 hover:text-[#001F5B] disabled:opacity-30 cursor-pointer"
                            title="Descer prioridade"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMutating}
                            onClick={() => handleToggleActive(tip)}
                            className="h-7.5 px-2 text-[11px] border-slate-200 cursor-pointer"
                            title={tip.active ? 'Desativar dica' : 'Ativar dica'}
                          >
                            <Power className={`w-3.5 h-3.5 ${tip.active ? 'text-emerald-600' : 'text-slate-400'}`} />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMutating}
                            onClick={() => openEditTip(tip)}
                            className="h-7.5 px-2 text-[11px] border-slate-200 cursor-pointer"
                            title="Editar dica"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isMutating}
                            onClick={() => handleDeleteTip(tip)}
                            className="h-7.5 w-7.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Excluir dica"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
                <tr>
                  <th className="px-4 py-3">Destino / Key</th>
                  <th className="px-4 py-3 text-center">Ordem</th>
                  <th className="px-4 py-3">Dica</th>
                  <th className="px-4 py-3">Origem</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTips.map((tip) => {
                  const sourceBadge = SOURCE_LABELS[tip.source] ?? SOURCE_LABELS.PLACEHOLDER;
                  return (
                    <tr key={tip.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{tip.destinationName}</div>
                        <div className="text-[10px] font-mono text-slate-400">{tip.destinationKey}</div>
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-[#001F5B]">
                        #{tip.sortOrder}
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <div className="font-semibold text-slate-900">{tip.title}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-2">{tip.body}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${sourceBadge.style}`}>
                          {sourceBadge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={tip.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMutating}
                            onClick={() => handleToggleActive(tip)}
                            className="h-7 px-2 border-slate-200 cursor-pointer"
                            title={tip.active ? 'Desativar' : 'Ativar'}
                          >
                            <Power className={`w-3.5 h-3.5 ${tip.active ? 'text-emerald-600' : 'text-slate-400'}`} />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMutating}
                            onClick={() => openEditTip(tip)}
                            className="h-7 px-2 border-slate-200 cursor-pointer"
                            title="Editar"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isMutating}
                            onClick={() => handleDeleteTip(tip)}
                            className="h-7 px-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Sheet: Create / Edit Destination Tip */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg bg-white border-l border-slate-200 p-6 overflow-y-auto"
        >
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingTip ? 'Editar Dica de Destino' : 'Nova Dica de Destino'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Dicas ativas são servidas na Home paga do app ordenadas por <code className="font-mono">sortOrder</code>{' '}
              (máximo de 3 exibidas por <code className="font-mono">destinationKey</code>).
            </SheetDescription>
          </SheetHeader>

          {formError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveTip} className="space-y-4 pt-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Nome do Destino *</label>
                <Input
                  required
                  placeholder="Ex: Roma"
                  value={formDestinationName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setFormDestinationName(nextName);
                    if (autoSyncKey) {
                      setFormDestinationKey(normalizeDestinationKey(nextName));
                    }
                  }}
                  className="h-9 text-xs bg-slate-50"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Chave (destinationKey) *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setFormDestinationKey(normalizeDestinationKey(formDestinationName));
                      setAutoSyncKey(true);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#001F5B] hover:text-[#FF6A00] cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    Normalizar
                  </button>
                </div>
                <Input
                  required
                  placeholder="ex: roma"
                  value={formDestinationKey}
                  onChange={(e) => {
                    setAutoSyncKey(false);
                    setFormDestinationKey(e.target.value);
                  }}
                  className="h-9 text-xs bg-slate-50 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Título da Dica *</label>
              <Input
                required
                placeholder="Ex: Diversifique as formas de pagamento"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Conteúdo da Dica *</label>
                <span className="text-[10px] text-slate-400 font-mono">{formBody.length} caracteres</span>
              </div>
              <textarea
                required
                rows={4}
                placeholder="Escreva uma dica prática, direta e útil para quem vai viajar a este destino..."
                value={formBody}
                onChange={(e) => setFormBody(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Ordem (sortOrder) *</label>
                <Input
                  type="number"
                  min={0}
                  required
                  value={formSortOrder}
                  onChange={(e) => setFormSortOrder(Math.max(0, Number(e.target.value)))}
                  className="h-9 text-xs bg-slate-50"
                />
                <p className="text-[10px] text-slate-400">Único por destinationKey (0, 1, 2...)</p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Origem (source)</label>
                <select
                  value={formSource}
                  onChange={(e) => setFormSource(e.target.value as DestinationTipSource)}
                  className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="PLACEHOLDER">PLACEHOLDER (Curadoria manual)</option>
                  <option value="ITINERARY_PIN">ITINERARY_PIN</option>
                  <option value="GROK">GROK</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer">
              <input
                type="checkbox"
                checked={formActive}
                onChange={(e) => setFormActive(e.target.checked)}
                className="rounded border-slate-300 text-[#001F5B] focus:ring-[#001F5B] cursor-pointer"
              />
              <div>
                <div className="font-semibold text-slate-800 text-xs">Dica ativa na Home</div>
                <div className="text-[10px] text-slate-500">
                  Desmarque para manter salva sem exibir aos viajantes.
                </div>
              </div>
            </label>

            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <label className="font-semibold text-slate-700">Google Place ID (opcional)</label>
              <div className="flex gap-1.5">
                <Input
                  placeholder="ChIJ..."
                  value={formProviderPlaceId}
                  onChange={(e) => setFormProviderPlaceId(e.target.value)}
                  className="h-9 text-xs bg-slate-50 font-mono flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSearchingPlaces}
                  onClick={handleSearchPlaceId}
                  className="h-9 px-2.5 text-xs border-slate-200 cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5 mr-1" />
                  {isSearchingPlaces ? '...' : 'Buscar'}
                </Button>
              </div>
              <Input
                placeholder="Buscar no Google Places (padrão: Nome do Destino)"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                className="h-8 text-[11px] bg-white border-dashed border-slate-200"
              />
              {placeResults.length > 0 && (
                <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                  {placeResults.map((place) => (
                    <button
                      key={place.providerPlaceId}
                      type="button"
                      onClick={() => {
                        setFormProviderPlaceId(place.providerPlaceId);
                        setPlaceResults([]);
                      }}
                      className="w-full text-left px-2.5 py-2 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-slate-800 text-[11px]">{place.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{place.formattedAddress}</div>
                      <div className="text-[9px] font-mono text-slate-400">{place.providerPlaceId}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isMutating ? 'Salvando...' : editingTip ? 'Salvar Alterações' : 'Criar Dica'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
