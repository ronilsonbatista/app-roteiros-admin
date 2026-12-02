'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  listBaseTrips,
  createBaseTrip,
  updateBaseTrip,
  deleteBaseTrip,
  getHomeDestinationReadiness,
  slugifyDestination,
  BaseTrip,
  BaseTripStatus,
  BaseTripVisibility,
  CreateBaseTripDto,
  UpdateBaseTripDto,
} from '@/services/base-trips.service';
import { searchPlaces, PlaceSearchResult } from '@/services/trips.service';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/admin/page-header';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';

import {
  Plus,
  Compass,
  MapPin,
  Eye,
  Edit,
  Trash2,
  RefreshCw,
  Home,
  Search,
  CheckCircle2,
  AlertCircle,
  Images,
  Lightbulb,
  Wand2,
} from 'lucide-react';

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { data?: { message?: string | string[] } } }).response;
    const message = response?.data?.message;
    if (Array.isArray(message)) return message.join(', ');
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

type HomeFilter = 'ALL' | 'HOME_ACTIVE' | 'HOME_INCOMPLETE' | 'NOT_HOME';

export default function BaseTripsListPage() {
  const [baseTrips, setBaseTrips] = useState<BaseTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('ALL');
  const [homeFilter, setHomeFilter] = useState<HomeFilter>('ALL');

  // Form Drawer state
  const [isOpen, setIsOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<BaseTrip | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form fields state
  const [formTitle, setFormTitle] = useState('');
  const [formDestination, setFormDestination] = useState('');
  const [formCountry, setFormCountry] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formRegion, setFormRegion] = useState('');
  const [formNumberOfDays, setFormNumberOfDays] = useState(1);
  const [formProfile, setFormProfile] = useState('');
  const [formShortDesc, setFormShortDesc] = useState('');
  const [formFullDesc, setFormFullDesc] = useState('');
  const [formBestTime, setFormBestTime] = useState('');
  const [formClimate, setFormClimate] = useState('');
  const [formAverageBudget, setFormAverageBudget] = useState('');
  const [formCurrency, setFormCurrency] = useState('BRL');
  const [formLanguage, setFormLanguage] = useState('Português');
  const [formTags, setFormTags] = useState('');
  const [formStatus, setFormStatus] = useState<BaseTripStatus>('DRAFT');
  const [formVisibility, setFormVisibility] = useState<BaseTripVisibility>('PRIVATE');

  // Home Destinations fields
  const [formSlug, setFormSlug] = useState('');
  const [formCoverImage, setFormCoverImage] = useState('');
  const [formCardImage, setFormCardImage] = useState('');
  const [formHomeSortOrder, setFormHomeSortOrder] = useState('');
  const [formProviderPlaceId, setFormProviderPlaceId] = useState('');

  // Inline Google Places helper for providerPlaceId
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceSearchResult[]>([]);
  const [isSearchingPlaces, setIsSearchingPlaces] = useState(false);

  const fetchBaseTrips = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await listBaseTrips();
      setBaseTrips(data);
    } catch (err: unknown) {
      console.error('Error fetching base trips:', err);
      setError(extractErrorMessage(err, 'Não foi possível carregar os roteiros base.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listBaseTrips()
      .then((data) => {
        if (active) setBaseTrips(data);
      })
      .catch((err: unknown) => {
        console.error('Error fetching base trips:', err);
        if (active) setError(extractErrorMessage(err, 'Não foi possível carregar os roteiros base.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredTrips = useMemo(() => {
    let result = [...baseTrips];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          (t.city && t.city.toLowerCase().includes(q)) ||
          (t.country && t.country.toLowerCase().includes(q)) ||
          (t.slug && t.slug.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (visibilityFilter !== 'ALL') {
      result = result.filter((t) => t.visibility === visibilityFilter);
    }

    if (homeFilter !== 'ALL') {
      result = result.filter((t) => {
        const readiness = getHomeDestinationReadiness(t);
        if (homeFilter === 'HOME_ACTIVE') return readiness.isActiveOnHome;
        if (homeFilter === 'HOME_INCOMPLETE') return readiness.isConfiguredForHome && !readiness.isActiveOnHome;
        return !readiness.isConfiguredForHome;
      });
    }

    return result;
  }, [baseTrips, searchQuery, statusFilter, visibilityFilter, homeFilter]);

  const handleOpenCreate = () => {
    setEditingTrip(null);
    setFormError(null);
    setFormTitle('');
    setFormDestination('');
    setFormCountry('');
    setFormCity('');
    setFormRegion('');
    setFormNumberOfDays(3);
    setFormProfile('CASAL');
    setFormShortDesc('');
    setFormFullDesc('');
    setFormBestTime('Ano todo');
    setFormClimate('Temperado');
    setFormAverageBudget('1500');
    setFormCurrency('BRL');
    setFormLanguage('Português');
    setFormTags('gastronomia, cultura, passeio');
    setFormStatus('DRAFT');
    setFormVisibility('PRIVATE');
    setFormSlug('');
    setFormCoverImage('');
    setFormCardImage('');
    setFormHomeSortOrder('');
    setFormProviderPlaceId('');
    setPlaceQuery('');
    setPlaceResults([]);
    setIsOpen(true);
  };

  const handleOpenEdit = (trip: BaseTrip) => {
    setEditingTrip(trip);
    setFormError(null);
    setFormTitle(trip.title);
    setFormDestination(trip.destination);
    setFormCountry(trip.country || '');
    setFormCity(trip.city || '');
    setFormRegion(trip.region || '');
    setFormNumberOfDays(trip.numberOfDays);
    setFormProfile(trip.profile || '');
    setFormShortDesc(trip.shortDescription || '');
    setFormFullDesc(trip.fullDescription || '');
    setFormBestTime(trip.bestTime || '');
    setFormClimate(trip.climate || '');
    setFormAverageBudget(trip.averageBudget ? trip.averageBudget.toString() : '');
    setFormCurrency(trip.currency || 'BRL');
    setFormLanguage(trip.language || 'Português');
    setFormTags(trip.tags ? trip.tags.join(', ') : '');
    setFormStatus(trip.status);
    setFormVisibility(trip.visibility);
    setFormSlug(trip.slug || '');
    setFormCoverImage(trip.coverImage || '');
    setFormCardImage(trip.cardImage || '');
    setFormHomeSortOrder(
      trip.homeSortOrder !== null && trip.homeSortOrder !== undefined ? String(trip.homeSortOrder) : ''
    );
    setFormProviderPlaceId(trip.providerPlaceId || '');
    setPlaceQuery(trip.destination || '');
    setPlaceResults([]);
    setIsOpen(true);
  };

  const handleSearchPlaceId = async () => {
    const query = (placeQuery || formDestination).trim();
    if (!query) return;
    setIsSearchingPlaces(true);
    try {
      const results = await searchPlaces(query);
      setPlaceResults(results);
    } catch (err: unknown) {
      console.error('Error searching places:', err);
      setFormError(extractErrorMessage(err, 'Erro ao buscar destinos no Google Places.'));
    } finally {
      setIsSearchingPlaces(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formTitle.trim() || !formDestination.trim()) {
      setFormError('Por favor, preencha o Título e o Destino.');
      return;
    }

    if (formSlug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(formSlug.trim())) {
      setFormError('O slug deve usar apenas letras minúsculas, números e hífen (ex: rio-de-janeiro).');
      return;
    }

    const parsedHomeSortOrder =
      formHomeSortOrder.trim() !== '' ? Number(formHomeSortOrder.trim()) : null;
    if (
      parsedHomeSortOrder !== null &&
      (!Number.isInteger(parsedHomeSortOrder) || parsedHomeSortOrder < 0)
    ) {
      setFormError('Ordem na Home deve ser um número inteiro maior ou igual a 0.');
      return;
    }

    if (formStatus === 'PUBLISHED') {
      const daysCount = editingTrip?.days?.length ?? editingTrip?._count?.days ?? 0;
      if (daysCount === 0) {
        setFormError(
          'Não é possível publicar um Roteiro Base sem nenhum dia cadastrado. Adicione os dias e atrações antes de publicar.'
        );
        return;
      }
      if (
        !window.confirm(
          'Deseja realmente definir este Roteiro Base como PUBLICADO? Ele ficará visível e elegível para alimentar gerações de roteiro.'
        )
      ) {
        return;
      }
    }

    setIsSaving(true);
    try {
      const tagsArray = formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload: CreateBaseTripDto | UpdateBaseTripDto = {
        title: formTitle.trim(),
        destination: formDestination.trim(),
        country: formCountry.trim() || undefined,
        city: formCity.trim() || undefined,
        region: formRegion.trim() || undefined,
        numberOfDays: Number(formNumberOfDays),
        profile: formProfile.trim() || undefined,
        shortDescription: formShortDesc.trim() || undefined,
        fullDescription: formFullDesc.trim() || undefined,
        bestTime: formBestTime.trim() || undefined,
        climate: formClimate.trim() || undefined,
        averageBudget: formAverageBudget ? Number(formAverageBudget) : undefined,
        currency: formCurrency,
        language: formLanguage,
        tags: tagsArray,
        status: formStatus,
        visibility: formVisibility,
      };

      // Include coverImage & Home Destinations fields only when populated or explicitly changed
      const trimmedCover = formCoverImage.trim();
      if (trimmedCover) {
        payload.coverImage = trimmedCover;
      } else if (editingTrip?.coverImage) {
        payload.coverImage = null;
      }

      const trimmedSlug = formSlug.trim();
      if (trimmedSlug) {
        payload.slug = trimmedSlug;
      } else if (editingTrip?.slug) {
        payload.slug = null;
      }

      const trimmedCardImage = formCardImage.trim();
      if (trimmedCardImage) {
        payload.cardImage = trimmedCardImage;
      } else if (editingTrip?.cardImage) {
        payload.cardImage = null;
      }

      if (parsedHomeSortOrder !== null) {
        payload.homeSortOrder = parsedHomeSortOrder;
      } else if (editingTrip && editingTrip.homeSortOrder !== null && editingTrip.homeSortOrder !== undefined) {
        payload.homeSortOrder = null;
      }

      const trimmedPlaceId = formProviderPlaceId.trim();
      if (trimmedPlaceId) {
        payload.providerPlaceId = trimmedPlaceId;
      } else if (editingTrip?.providerPlaceId) {
        payload.providerPlaceId = null;
      }

      if (editingTrip) {
        await updateBaseTrip(editingTrip.id, payload);
      } else {
        await createBaseTrip(payload as CreateBaseTripDto);
      }

      setIsOpen(false);
      await fetchBaseTrips();
    } catch (err: unknown) {
      console.error('Failed to save base trip:', err);
      setFormError(extractErrorMessage(err, 'Erro ao salvar o roteiro base.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o Roteiro Base "${title}"?`)) return;
    try {
      await deleteBaseTrip(id);
      await fetchBaseTrips();
    } catch (err: unknown) {
      console.error('Failed to delete base trip:', err);
      alert(extractErrorMessage(err, 'Erro ao excluir roteiro base.'));
    }
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== 'ALL' || visibilityFilter !== 'ALL' || homeFilter !== 'ALL'
  );

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setVisibilityFilter('ALL');
    setHomeFilter('ALL');
  };

  const draftHomeReadiness = getHomeDestinationReadiness({
    status: formStatus,
    visibility: formVisibility,
    slug: formSlug,
    homeSortOrder: formHomeSortOrder.trim() !== '' ? Number(formHomeSortOrder) : null,
    providerPlaceId: formProviderPlaceId,
    coverImage: formCoverImage,
    cardImage: formCardImage,
  });

  const homeActiveCount = baseTrips.filter((t) => getHomeDestinationReadiness(t).isActiveOnHome).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        category="VIAGENS & ROTEIROS"
        title="Biblioteca de Destinos & Curadoria"
        subtitle="Destinos pré-curados, sessão escrita, configuração de Home Destinations e biblioteca oficial de atrações e restaurantes para a IA 2GO"
        breadcrumbs={[
          { label: 'Viagens', href: '/trips' },
          { label: 'Biblioteca de Destinos' },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/image-bank">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer"
              >
                <Images className="w-3.5 h-3.5 mr-1.5 text-[#001F5B]" />
                Image Bank
              </Button>
            </Link>
            <Link href="/home-tips">
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 mr-1.5 text-[#FF6A00]" />
                Dicas de Destino
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBaseTrips}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Novo Destino
            </Button>
          </div>
        }
      />

      {/* Home Destinations Quick Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#001F5B]/5 border border-[#001F5B]/15 rounded-xl text-xs">
        <div className="flex items-center gap-2.5 text-[#001F5B]">
          <Home className="w-4 h-4 shrink-0 text-[#FF6A00]" />
          <span>
            <strong>{homeActiveCount}</strong> destino(s) elegível(is) na Home do app (
            <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-slate-200">
              GET /home/destinations
            </code>
            ). Requer <span className="font-semibold">PUBLISHED + PUBLIC + slug + ordem + Place ID + capa</span>.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setHomeFilter(homeFilter === 'HOME_ACTIVE' ? 'ALL' : 'HOME_ACTIVE')}
          className="text-[11px] font-semibold text-[#001F5B] hover:text-[#FF6A00] underline cursor-pointer"
        >
          {homeFilter === 'HOME_ACTIVE' ? 'Mostrar todos' : 'Filtrar ativos na Home'}
        </button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Buscar por título, destino, cidade, país ou slug..."
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      >
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Todos os Status</option>
          <option value="DRAFT">DRAFT (Rascunho)</option>
          <option value="PUBLISHED">PUBLISHED (Publicado)</option>
          <option value="ARCHIVED">ARCHIVED (Arquivado)</option>
        </select>

        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Todas as Visibilidades</option>
          <option value="PUBLIC">PUBLIC (Público)</option>
          <option value="INTERNAL">INTERNAL (Interno)</option>
          <option value="PRIVATE">PRIVATE (Privado)</option>
        </select>

        <select
          value={homeFilter}
          onChange={(e) => setHomeFilter(e.target.value as HomeFilter)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Home: Todos</option>
          <option value="HOME_ACTIVE">Ativos na Home</option>
          <option value="HOME_INCOMPLETE">Home incompleta</option>
          <option value="NOT_HOME">Fora da Home</option>
        </select>
      </FilterBar>

      {/* Error */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Table Card */}
      <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
              <tr>
                <th className="px-4 py-3">Roteiro Base / Destino</th>
                <th className="px-4 py-3">Localização</th>
                <th className="px-4 py-3 text-center">Dias</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Visibilidade</th>
                <th className="px-4 py-3">Home App</th>
                <th className="px-4 py-3 text-[#001F5B]">Perfil</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                    Carregando catálogo de roteiros base...
                  </td>
                </tr>
              ) : filteredTrips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    <EmptyState
                      icon={Compass}
                      title="Nenhum roteiro base encontrado"
                      description="Não foram encontrados modelos de roteiro para os filtros selecionados."
                      action={hasActiveFilters ? { label: 'Limpar Filtros', onClick: resetFilters } : undefined}
                    />
                  </td>
                </tr>
              ) : (
                filteredTrips.map((trip) => {
                  const readiness = getHomeDestinationReadiness(trip);
                  return (
                    <tr key={trip.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FF6A00] shrink-0" />
                          {trip.title}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <span>{trip.destination}</span>
                          {trip.slug && (
                            <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                              /{trip.slug}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {trip.city ? `${trip.city}, ` : ''}
                        {trip.country || 'N/D'}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900">
                        {trip.numberOfDays} dias
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={trip.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={trip.visibility === 'PUBLIC' ? 'ACTIVE' : 'INACTIVE'}
                          label={trip.visibility}
                        />
                      </td>
                      <td className="px-4 py-3">
                        {readiness.isActiveOnHome ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Home className="w-3 h-3" />
                            #{trip.homeSortOrder} Ativo
                          </span>
                        ) : readiness.isConfiguredForHome ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200"
                            title={`Falta: ${readiness.missingCriteria.join(', ')}`}
                          >
                            <AlertCircle className="w-3 h-3" />
                            {trip.homeSortOrder !== null && trip.homeSortOrder !== undefined
                              ? `#${trip.homeSortOrder} Incompleto`
                              : 'Incompleto'}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Fora da Home</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {trip.profile || 'Geral'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link href={`/base-trips/${trip.id}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Ver / Editar Itinerário Diário"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(trip)}
                            className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="Editar Informações"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(trip.id, trip.title)}
                            className="text-xs h-7 px-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Excluir"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Drawer: Form Base Trip */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto"
        >
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingTrip ? 'Editar Roteiro Base' : 'Novo Roteiro Base'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Cadastre as informações gerais do template e, se desejar, configure a exibição na Home Destinations do app.
            </SheetDescription>
          </SheetHeader>

          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 pt-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Título do Roteiro *</label>
              <Input
                type="text"
                placeholder="Ex: Paris Clássica & Gastronômica"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Destino Principal *</label>
              <Input
                type="text"
                placeholder="Ex: Paris"
                value={formDestination}
                onChange={(e) => setFormDestination(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">País</label>
                <Input
                  type="text"
                  placeholder="França"
                  value={formCountry}
                  onChange={(e) => setFormCountry(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Cidade</label>
                <Input
                  type="text"
                  placeholder="Paris"
                  value={formCity}
                  onChange={(e) => setFormCity(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Duração (Dias)</label>
                <Input
                  type="number"
                  min={1}
                  value={formNumberOfDays}
                  onChange={(e) => setFormNumberOfDays(Number(e.target.value))}
                  required
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Perfil Recomendado</label>
                <Input
                  type="text"
                  placeholder="Ex: Casal, Família, Solo"
                  value={formProfile}
                  onChange={(e) => setFormProfile(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Melhor Época (bestTime)</label>
                <Input
                  type="text"
                  placeholder="Ex: Primavera e Outono"
                  value={formBestTime}
                  onChange={(e) => setFormBestTime(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Clima</label>
                <Input
                  type="text"
                  placeholder="Ex: Temperado"
                  value={formClimate}
                  onChange={(e) => setFormClimate(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as BaseTripStatus)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Visibilidade</label>
                <select
                  value={formVisibility}
                  onChange={(e) => setFormVisibility(e.target.value as BaseTripVisibility)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="INTERNAL">INTERNAL</option>
                  <option value="PRIVATE">PRIVATE</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Resumo Curto</label>
              <textarea
                rows={2}
                value={formShortDesc}
                onChange={(e) => setFormShortDesc(e.target.value)}
                className="w-full p-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Tags (Separadas por vírgula)</label>
              <Input
                type="text"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                className="text-xs h-9 bg-slate-50 font-mono"
              />
            </div>

            {/* Home Destinations Section */}
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-[#001F5B] uppercase text-[11px] tracking-wider">
                  <Home className="w-3.5 h-3.5 text-[#FF6A00]" />
                  Home Destinations (App)
                </div>
                {draftHomeReadiness.isActiveOnHome ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    <CheckCircle2 className="w-3 h-3" />
                    Pronto para Home
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-500">
                    {draftHomeReadiness.isConfiguredForHome ? 'Configuração parcial' : 'Opcional'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700">Slug</label>
                    <button
                      type="button"
                      onClick={() => setFormSlug(slugifyDestination(formDestination || formTitle))}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#001F5B] hover:text-[#FF6A00] cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      Gerar
                    </button>
                  </div>
                  <Input
                    type="text"
                    placeholder="ex: rio-de-janeiro"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                    className="text-xs h-9 bg-slate-50 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Ordem na Home (homeSortOrder)</label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Vazio = fora da Home"
                    value={formHomeSortOrder}
                    onChange={(e) => setFormHomeSortOrder(e.target.value)}
                    className="text-xs h-9 bg-slate-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">URL da Capa (coverImage)</label>
                <Input
                  type="url"
                  placeholder="https://..."
                  value={formCoverImage}
                  onChange={(e) => setFormCoverImage(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">URL do Card na Home (cardImage)</label>
                <Input
                  type="url"
                  placeholder="https://... (opcional, substitui a capa no card)"
                  value={formCardImage}
                  onChange={(e) => setFormCardImage(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Google Place ID (providerPlaceId)</label>
                <div className="flex gap-1.5">
                  <Input
                    type="text"
                    placeholder="ChIJ..."
                    value={formProviderPlaceId}
                    onChange={(e) => setFormProviderPlaceId(e.target.value)}
                    className="text-xs h-9 bg-slate-50 font-mono flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSearchingPlaces}
                    onClick={handleSearchPlaceId}
                    className="h-9 px-2.5 text-xs border-slate-200 cursor-pointer shrink-0"
                    title="Buscar Place ID pelo nome do destino"
                  >
                    <Search className="w-3.5 h-3.5 mr-1" />
                    {isSearchingPlaces ? '...' : 'Buscar'}
                  </Button>
                </div>
                <Input
                  type="text"
                  placeholder="Termo de busca no Google Places (padrão: Destino)"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  className="text-[11px] h-8 bg-white border-dashed border-slate-200"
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

              {draftHomeReadiness.isConfiguredForHome && !draftHomeReadiness.isActiveOnHome && (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800">
                  <strong>Falta para aparecer na Home:</strong> {draftHomeReadiness.missingCriteria.join(', ')}.
                </div>
              )}
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isSaving ? 'Salvando...' : 'Salvar Roteiro Base'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
