'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  listImageBankDestinations,
  createImageBankDestination,
  getImageBankDestination,
  updateImageBankDestination,
  deleteImageBankDestination,
  createImageBankCity,
  updateImageBankCity,
  deleteImageBankCity,
  uploadImageBankSpotImage,
  updateImageBankSpotImage,
  deleteImageBankSpotImage,
  AdminDestinationListItem,
  AdminDestinationDetail,
  AdminCityDetail,
  AdminSpotImage,
  ImageBankStatus,
  PUBLISHED_CITY_IMAGE_COUNT,
} from '@/services/image-bank.service';
import { slugifyDestination } from '@/services/base-trips.service';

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
  Images,
  Plus,
  RefreshCw,
  Globe,
  MapPin,
  Edit,
  Trash2,
  Upload,
  CheckCircle2,
  EyeOff,
  ExternalLink,
  AlertTriangle,
  Compass,
  Lightbulb,
  Wand2,
  ArrowLeftRight,
  ImagePlus,
  FolderOpen,
} from 'lucide-react';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const SLOTS = [1, 2, 3, 4, 5] as const;

function extractApiError(err: unknown, fallback: string): { status?: number; message: string } {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { status?: number; data?: { message?: string | string[] } } }).response;
    const raw = response?.data?.message;
    const message = Array.isArray(raw) ? raw.join(', ') : typeof raw === 'string' && raw.trim() ? raw : fallback;
    return { status: response?.status, message };
  }
  return { message: fallback };
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageBankPage() {
  // List state
  const [destinations, setDestinations] = useState<AdminDestinationListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const limit = 50;

  const [statusFilter, setStatusFilter] = useState<'ALL' | ImageBankStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [listError, setListError] = useState<{ status?: number; message: string } | null>(null);

  // Selected destination detail state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<AdminDestinationDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  // Destination form sheet
  const [destSheetOpen, setDestSheetOpen] = useState(false);
  const [editingDest, setEditingDest] = useState<AdminDestinationDetail | null>(null);
  const [destName, setDestName] = useState('');
  const [destCountry, setDestCountry] = useState('');
  const [destSlug, setDestSlug] = useState('');
  const [destRegion, setDestRegion] = useState('');
  const [destSummary, setDestSummary] = useState('');
  const [destFormError, setDestFormError] = useState<string | null>(null);

  // City form sheet
  const [citySheetOpen, setCitySheetOpen] = useState(false);
  const [editingCity, setEditingCity] = useState<AdminCityDetail | null>(null);
  const [cityName, setCityName] = useState('');
  const [citySlug, setCitySlug] = useState('');
  const [citySummary, setCitySummary] = useState('');
  const [citySortOrder, setCitySortOrder] = useState('');
  const [cityFormError, setCityFormError] = useState<string | null>(null);

  // Image upload sheet (POST /admin/image-bank/cities/:cityId/images)
  const [uploadSheetOpen, setUploadSheetOpen] = useState(false);
  const [uploadTargetCity, setUploadTargetCity] = useState<AdminCityDetail | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadSpotName, setUploadSpotName] = useState('');
  const [uploadAltText, setUploadAltText] = useState('');
  const [uploadSortOrder, setUploadSortOrder] = useState<number>(1);
  const [uploadFormError, setUploadFormError] = useState<string | null>(null);

  // Image metadata/order edit sheet (PATCH /admin/image-bank/images/:id)
  const [editImageSheetOpen, setEditImageSheetOpen] = useState(false);
  const [editingImage, setEditingImage] = useState<AdminSpotImage | null>(null);
  const [editImageSpotName, setEditImageSpotName] = useState('');
  const [editImageAltText, setEditImageAltText] = useState('');
  const [editImageSortOrder, setEditImageSortOrder] = useState<number>(1);
  const [editImageFormError, setEditImageFormError] = useState<string | null>(null);

  const fetchDestinations = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const page = await listImageBankDestinations({
        limit,
        offset,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setDestinations(page.items);
      setTotal(page.total);
    } catch (err: unknown) {
      console.error('Error fetching image bank destinations:', err);
      setListError(extractApiError(err, 'Não foi possível carregar os destinos do Image Bank.'));
    } finally {
      setIsLoadingList(false);
    }
  }, [limit, offset, statusFilter]);

  const fetchDestinationDetail = useCallback(async (id: string) => {
    setIsLoadingDetail(true);
    setDetailError(null);
    try {
      const detail = await getImageBankDestination(id);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      console.error('Error fetching image bank destination detail:', err);
      setDetailError(extractApiError(err, 'Não foi possível carregar os detalhes do destino.').message);
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    listImageBankDestinations({
      limit,
      offset,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
    })
      .then((page) => {
        if (!active) return;
        setDestinations(page.items);
        setTotal(page.total);
        setListError(null);
      })
      .catch((err: unknown) => {
        console.error('Error fetching image bank destinations:', err);
        if (active) setListError(extractApiError(err, 'Não foi possível carregar os destinos do Image Bank.'));
      })
      .finally(() => {
        if (active) setIsLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [limit, offset, statusFilter]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    getImageBankDestination(selectedId)
      .then((detail) => {
        if (!active) return;
        setSelectedDetail(detail);
        setDetailError(null);
      })
      .catch((err: unknown) => {
        console.error('Error fetching image bank destination detail:', err);
        if (active) setDetailError(extractApiError(err, 'Não foi possível carregar os detalhes do destino.').message);
      })
      .finally(() => {
        if (active) setIsLoadingDetail(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const filteredDestinations = useMemo(() => {
    if (!searchQuery.trim()) return destinations;
    const q = searchQuery.toLowerCase().trim();
    return destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.country.toLowerCase().includes(q) ||
        d.slug.toLowerCase().includes(q) ||
        (d.region && d.region.toLowerCase().includes(q))
    );
  }, [destinations, searchQuery]);

  const kpis = useMemo(() => {
    const publishedDestinations = destinations.filter((d) => d.status === 'PUBLISHED').length;
    const publishedCities = destinations.reduce((acc, d) => acc + d.publishedCityCount, 0);
    const draftCities = destinations.reduce((acc, d) => acc + d.draftCityCount, 0);
    const totalImages = destinations.reduce((acc, d) => acc + d.originalImageCount, 0);
    return { publishedDestinations, publishedCities, draftCities, totalImages };
  }, [destinations]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setActionFeedback({ type, message });
  };

  // --- Destination handlers ---
  const openCreateDestination = () => {
    setEditingDest(null);
    setDestName('');
    setDestCountry('');
    setDestSlug('');
    setDestRegion('');
    setDestSummary('');
    setDestFormError(null);
    setDestSheetOpen(true);
  };

  const openEditDestination = (dest: AdminDestinationDetail) => {
    setEditingDest(dest);
    setDestName(dest.name);
    setDestCountry(dest.country);
    setDestSlug(dest.slug);
    setDestRegion(dest.region || '');
    setDestSummary(dest.summary || '');
    setDestFormError(null);
    setDestSheetOpen(true);
  };

  const handleSaveDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    setDestFormError(null);

    if (!destName.trim() || !destCountry.trim()) {
      setDestFormError('Nome e País são obrigatórios.');
      return;
    }
    if (destSlug.trim() && !SLUG_REGEX.test(destSlug.trim())) {
      setDestFormError('Slug deve usar letras minúsculas, números e hífen (ex: rio-de-janeiro).');
      return;
    }

    setIsMutating(true);
    try {
      if (editingDest) {
        const updated = await updateImageBankDestination(editingDest.id, {
          name: destName.trim(),
          country: destCountry.trim(),
          slug: destSlug.trim() || undefined,
          region: destRegion.trim() ? destRegion.trim() : null,
          summary: destSummary.trim() ? destSummary.trim() : null,
        });
        setSelectedDetail(updated);
        showFeedback('success', `Destino "${updated.name}" atualizado com sucesso.`);
      } else {
        const created = await createImageBankDestination({
          name: destName.trim(),
          country: destCountry.trim(),
          slug: destSlug.trim() || undefined,
          region: destRegion.trim() ? destRegion.trim() : null,
          summary: destSummary.trim() ? destSummary.trim() : null,
        });
        setSelectedId(created.id);
        setSelectedDetail(created);
        showFeedback('success', `Destino "${created.name}" criado em rascunho (DRAFT).`);
      }
      setDestSheetOpen(false);
      await fetchDestinations();
    } catch (err: unknown) {
      setDestFormError(extractApiError(err, 'Erro ao salvar destino no Image Bank.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleDestinationStatus = async (dest: AdminDestinationDetail) => {
    const nextStatus: ImageBankStatus = dest.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    if (nextStatus === 'PUBLISHED') {
      const publishedCount = dest.cities.filter((c) => c.status === 'PUBLISHED').length;
      if (publishedCount < 1) {
        showFeedback('error', 'Um destino publicado precisa ter ao menos uma cidade publicada.');
        return;
      }
    }
    setIsMutating(true);
    try {
      const updated = await updateImageBankDestination(dest.id, { status: nextStatus });
      setSelectedDetail(updated);
      showFeedback(
        'success',
        nextStatus === 'PUBLISHED'
          ? `Destino "${updated.name}" publicado.`
          : `Destino "${updated.name}" movido para rascunho (DRAFT).`
      );
      await fetchDestinations();
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao alterar status do destino.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteDestination = async (dest: AdminDestinationDetail) => {
    if (
      !window.confirm(
        `Deseja apagar o destino "${dest.name}" e todas as suas cidades e fotos no object storage? Esta ação não pode ser desfeita.`
      )
    ) {
      return;
    }
    setIsMutating(true);
    try {
      const res = await deleteImageBankDestination(dest.id);
      setSelectedId(null);
      setSelectedDetail(null);
      showFeedback(
        'success',
        `Destino "${dest.name}" removido (${res.deletedImageRows} objeto(s) de imagem apagado(s)).`
      );
      await fetchDestinations();
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao excluir destino.').message);
    } finally {
      setIsMutating(false);
    }
  };

  // --- City handlers ---
  const openCreateCity = () => {
    setEditingCity(null);
    setCityName('');
    setCitySlug('');
    setCitySummary('');
    setCitySortOrder('');
    setCityFormError(null);
    setCitySheetOpen(true);
  };

  const openEditCity = (city: AdminCityDetail) => {
    setEditingCity(city);
    setCityName(city.name);
    setCitySlug(city.slug);
    setCitySummary(city.summary || '');
    setCitySortOrder(String(city.sortOrder));
    setCityFormError(null);
    setCitySheetOpen(true);
  };

  const handleSaveCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    setCityFormError(null);

    if (!cityName.trim()) {
      setCityFormError('O nome da cidade é obrigatório.');
      return;
    }
    if (citySlug.trim() && !SLUG_REGEX.test(citySlug.trim())) {
      setCityFormError('Slug deve usar letras minúsculas, números e hífen.');
      return;
    }
    const parsedOrder = citySortOrder.trim() !== '' ? Number(citySortOrder.trim()) : undefined;
    if (parsedOrder !== undefined && (!Number.isInteger(parsedOrder) || parsedOrder < 0)) {
      setCityFormError('Ordem deve ser um número inteiro maior ou igual a 0.');
      return;
    }

    setIsMutating(true);
    try {
      if (editingCity) {
        await updateImageBankCity(editingCity.id, {
          name: cityName.trim(),
          slug: citySlug.trim() || undefined,
          summary: citySummary.trim() ? citySummary.trim() : null,
          sortOrder: parsedOrder,
        });
        showFeedback('success', `Cidade "${cityName.trim()}" atualizada.`);
      } else {
        await createImageBankCity(selectedDetail.id, {
          name: cityName.trim(),
          slug: citySlug.trim() || undefined,
          summary: citySummary.trim() ? citySummary.trim() : null,
          sortOrder: parsedOrder,
        });
        showFeedback('success', `Cidade "${cityName.trim()}" criada em rascunho (DRAFT).`);
      }
      setCitySheetOpen(false);
      await Promise.all([fetchDestinationDetail(selectedDetail.id), fetchDestinations()]);
    } catch (err: unknown) {
      setCityFormError(extractApiError(err, 'Erro ao salvar cidade.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleCityStatus = async (city: AdminCityDetail) => {
    if (!selectedDetail) return;
    const nextStatus: ImageBankStatus = city.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    if (nextStatus === 'PUBLISHED' && city.originalImageCount !== PUBLISHED_CITY_IMAGE_COUNT) {
      showFeedback(
        'error',
        `Para publicar "${city.name}", envie exatamente ${PUBLISHED_CITY_IMAGE_COUNT} fotos HD originais (atual: ${city.originalImageCount}).`
      );
      return;
    }
    setIsMutating(true);
    try {
      await updateImageBankCity(city.id, { status: nextStatus });
      showFeedback(
        'success',
        nextStatus === 'PUBLISHED'
          ? `Cidade "${city.name}" publicada.`
          : `Cidade "${city.name}" movida para rascunho (DRAFT).`
      );
      await Promise.all([fetchDestinationDetail(selectedDetail.id), fetchDestinations()]);
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao alterar status da cidade.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteCity = async (city: AdminCityDetail) => {
    if (!selectedDetail) return;
    if (
      !window.confirm(
        `Deseja apagar a cidade "${city.name}" e todas as suas fotos no object storage?`
      )
    ) {
      return;
    }
    setIsMutating(true);
    try {
      const res = await deleteImageBankCity(city.id);
      showFeedback(
        'success',
        `Cidade "${city.name}" removida (${res.deletedImageRows} objeto(s) de imagem apagado(s)).`
      );
      await Promise.all([fetchDestinationDetail(selectedDetail.id), fetchDestinations()]);
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao excluir cidade.').message);
    } finally {
      setIsMutating(false);
    }
  };

  // --- Image handlers ---
  const openUploadImage = (city: AdminCityDetail, slot: number, existing?: AdminSpotImage) => {
    setUploadTargetCity(city);
    setUploadFile(null);
    setUploadSortOrder(slot);
    setUploadSpotName(existing?.spotName || '');
    setUploadAltText(existing?.altText || '');
    setUploadFormError(null);
    setUploadSheetOpen(true);
  };

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTargetCity || !selectedDetail) return;
    setUploadFormError(null);

    if (!uploadFile) {
      setUploadFormError('Selecione uma imagem (JPEG, PNG ou WebP).');
      return;
    }
    if (!ALLOWED_MIME_TYPES.includes(uploadFile.type)) {
      setUploadFormError('Formato inválido. Envie JPEG, PNG ou WebP.');
      return;
    }
    if (uploadFile.size > 25 * 1024 * 1024) {
      setUploadFormError('O arquivo excede o limite de 25 MB.');
      return;
    }
    if (!uploadSpotName.trim() || !uploadAltText.trim()) {
      setUploadFormError('Nome do ponto turístico e texto alternativo são obrigatórios.');
      return;
    }

    setIsMutating(true);
    try {
      await uploadImageBankSpotImage(uploadTargetCity.id, {
        file: uploadFile,
        spotName: uploadSpotName.trim(),
        altText: uploadAltText.trim(),
        sortOrder: uploadSortOrder,
      });
      setUploadSheetOpen(false);
      showFeedback('success', `Foto #${uploadSortOrder} enviada para "${uploadTargetCity.name}".`);
      await Promise.all([fetchDestinationDetail(selectedDetail.id), fetchDestinations()]);
    } catch (err: unknown) {
      setUploadFormError(extractApiError(err, 'Erro ao enviar foto para o Image Bank.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const openEditImage = (image: AdminSpotImage) => {
    setEditingImage(image);
    setEditImageSpotName(image.spotName);
    setEditImageAltText(image.altText);
    setEditImageSortOrder(image.sortOrder);
    setEditImageFormError(null);
    setEditImageSheetOpen(true);
  };

  const handleSaveImageMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImage || !selectedDetail) return;
    setEditImageFormError(null);

    if (!editImageSpotName.trim() || !editImageAltText.trim()) {
      setEditImageFormError('Nome do ponto e texto alternativo são obrigatórios.');
      return;
    }

    setIsMutating(true);
    try {
      await updateImageBankSpotImage(editingImage.id, {
        spotName: editImageSpotName.trim(),
        altText: editImageAltText.trim(),
        sortOrder: editImageSortOrder,
      });
      setEditImageSheetOpen(false);
      showFeedback('success', 'Metadados e posição da foto atualizados.');
      await fetchDestinationDetail(selectedDetail.id);
    } catch (err: unknown) {
      setEditImageFormError(extractApiError(err, 'Erro ao atualizar metadados da foto.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteImage = async (city: AdminCityDetail, image: AdminSpotImage) => {
    if (!selectedDetail) return;
    if (city.status === 'PUBLISHED') {
      showFeedback(
        'error',
        'Cidade publicada precisa manter 5 imagens. Despublique a cidade antes de remover esta foto.'
      );
      return;
    }
    if (!window.confirm(`Remover a foto #${image.sortOrder} ("${image.spotName}")?`)) {
      return;
    }
    setIsMutating(true);
    try {
      await deleteImageBankSpotImage(image.id);
      showFeedback('success', `Foto "${image.spotName}" removida.`);
      await Promise.all([fetchDestinationDetail(selectedDetail.id), fetchDestinations()]);
    } catch (err: unknown) {
      showFeedback('error', extractApiError(err, 'Erro ao remover foto.').message);
    } finally {
      setIsMutating(false);
    }
  };

  const hasActiveFilters = Boolean(searchQuery.trim() || statusFilter !== 'ALL');
  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setOffset(0);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="CURADORIA VISUAL · BANCO DE IMAGENS HD"
        title="Image Bank"
        subtitle="Gerencie destinos, cidades e exatamente 5 fotos HD (sortOrder 1–5) por cidade publicada no banco dedicado (/admin/image-bank/*)."
        breadcrumbs={[
          { label: 'Biblioteca de Destinos', href: '/base-trips' },
          { label: 'Image Bank' },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <Link href="/base-trips">
              <Button variant="outline" size="sm" className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer">
                <Compass className="w-3.5 h-3.5 mr-1.5 text-[#001F5B]" />
                Biblioteca de Destinos
              </Button>
            </Link>
            <Link href="/home-tips">
              <Button variant="outline" size="sm" className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer">
                <Lightbulb className="w-3.5 h-3.5 mr-1.5 text-[#FF6A00]" />
                Dicas de Destino
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void fetchDestinations();
                if (selectedId) void fetchDestinationDetail(selectedId);
              }}
              disabled={isLoadingList}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoadingList ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={openCreateDestination}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Novo Destino
            </Button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Destinos no Banco" value={total} subtitle="Total cadastrado" icon={Globe} />
        <MetricCard
          title="Destinos Publicados"
          value={kpis.publishedDestinations}
          subtitle="Visíveis em /image-bank/*"
          icon={CheckCircle2}
          variant="primary"
        />
        <MetricCard
          title="Cidades (Pub / Rascunho)"
          value={`${kpis.publishedCities} / ${kpis.draftCities}`}
          subtitle="Publicada exige 5 fotos HD"
          icon={MapPin}
        />
        <MetricCard
          title="Fotos HD Originais"
          value={kpis.totalImages}
          subtitle="Variante ORIGINAL"
          icon={Images}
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

      {/* API unavailable / error notice */}
      {listError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              {listError.status === 404 || listError.status === 503
                ? 'Endpoints /admin/image-bank/* indisponíveis neste ambiente Core'
                : 'Erro ao consultar o Image Bank'}
            </p>
            <p>{listError.message}</p>
            {(listError.status === 404 || listError.status === 503) && (
              <p className="text-[11px] text-amber-700">
                Verifique se <code className="font-mono bg-white px-1 rounded">IMAGE_BANK_DATABASE_URL</code> está
                configurada e o deploy mais recente do Core está ativo.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filtrar destinos por nome, país, região ou slug..."
        hasActiveFilters={hasActiveFilters}
        onResetFilters={resetFilters}
      >
        <select
          value={statusFilter}
          onChange={(e) => {
            setIsLoadingList(true);
            setStatusFilter(e.target.value as 'ALL' | ImageBankStatus);
            setOffset(0);
          }}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="ALL">Todos os Status</option>
          <option value="PUBLISHED">PUBLISHED (Publicado)</option>
          <option value="DRAFT">DRAFT (Rascunho)</option>
        </select>
      </FilterBar>

      {/* Main Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Destinations list */}
        <div className="lg:col-span-4 space-y-3">
          <Card className="bg-white border border-slate-200/90 shadow-2xs rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                Destinos ({filteredDestinations.length})
              </span>
              {total > limit && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={offset === 0 || isLoadingList}
                    onClick={() => {
                      setIsLoadingList(true);
                      setOffset(Math.max(0, offset - limit));
                    }}
                    className="h-6 px-2 text-[10px] cursor-pointer"
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={offset + limit >= total || isLoadingList}
                    onClick={() => {
                      setIsLoadingList(true);
                      setOffset(offset + limit);
                    }}
                    className="h-6 px-2 text-[10px] cursor-pointer"
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </div>

            {isLoadingList ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                Carregando destinos...
              </div>
            ) : filteredDestinations.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={Images}
                  title="Nenhum destino encontrado"
                  description="Crie o primeiro destino em rascunho para cadastrar cidades e fotos HD."
                  action={{ label: 'Novo Destino', onClick: openCreateDestination, icon: Plus }}
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[680px] overflow-y-auto">
                {filteredDestinations.map((dest) => {
                  const isSelected = dest.id === selectedId;
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => {
                        if (dest.id !== selectedId) {
                          setIsLoadingDetail(true);
                          setDetailError(null);
                          setSelectedId(dest.id);
                        }
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#001F5B]/6 border-l-3 border-l-[#FF6A00]'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-xs truncate">{dest.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {dest.country}
                            {dest.region ? ` · ${dest.region}` : ''}
                          </div>
                        </div>
                        <StatusBadge status={dest.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                        <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                          /{dest.slug}
                        </span>
                        <span>
                          {dest.publishedCityCount} pub / {dest.draftCityCount} rascunho
                        </span>
                        <span className="font-semibold text-[#001F5B]">
                          {dest.originalImageCount} foto(s)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right column: Selected destination detail, cities & 5-slot HD photo grids */}
        <div className="lg:col-span-8 space-y-5">
          {!selectedId ? (
            <EmptyState
              icon={FolderOpen}
              title="Selecione um destino à esquerda"
              description="Escolha um destino do Image Bank para gerenciar suas cidades, enviar as 5 fotos HD por cidade e controlar a publicação."
              action={{ label: 'Criar Novo Destino', onClick: openCreateDestination, icon: Plus }}
            />
          ) : isLoadingDetail ? (
            <Card className="p-10 text-center text-xs text-slate-400 border-slate-200 rounded-xl">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#001F5B]" />
              Carregando cidades e URLs de leitura...
            </Card>
          ) : detailError || !selectedDetail ? (
            <Card className="p-6 border-rose-200 bg-rose-50 text-xs text-rose-700 rounded-xl">
              {detailError || 'Destino não encontrado.'}
            </Card>
          ) : (
            <>
              {/* Destination Header Card */}
              <Card className="bg-white border border-slate-200/90 shadow-2xs rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">{selectedDetail.name}</h2>
                      <StatusBadge status={selectedDetail.status} />
                      <span className="font-mono text-[11px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        /{selectedDetail.slug}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {selectedDetail.country}
                      {selectedDetail.region ? ` · ${selectedDetail.region}` : ''}
                    </p>
                    {selectedDetail.summary && (
                      <p className="text-xs text-slate-600 pt-1 leading-relaxed">{selectedDetail.summary}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => handleToggleDestinationStatus(selectedDetail)}
                      className={`text-xs h-8 cursor-pointer ${
                        selectedDetail.status === 'PUBLISHED'
                          ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                      title={
                        selectedDetail.status === 'DRAFT'
                          ? 'Publicar destino (exige ao menos 1 cidade publicada)'
                          : 'Despublicar destino para rascunho'
                      }
                    >
                      {selectedDetail.status === 'PUBLISHED' ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 mr-1" />
                          Despublicar
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          Publicar Destino
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => openEditDestination(selectedDetail)}
                      className="text-xs h-8 border-slate-200 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1" />
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isMutating}
                      onClick={() => handleDeleteDestination(selectedDetail)}
                      className="text-xs h-8 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50/70 flex items-center justify-between flex-wrap gap-2 text-xs">
                  <span className="text-slate-600">
                    <strong>{selectedDetail.cities.length}</strong> cidade(s) cadastrada(s) ·{' '}
                    <strong>{selectedDetail.cities.filter((c) => c.status === 'PUBLISHED').length}</strong> publicada(s)
                  </span>
                  <Button
                    size="sm"
                    onClick={openCreateCity}
                    className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-8 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Nova Cidade
                  </Button>
                </div>
              </Card>

              {/* Cities List */}
              {selectedDetail.cities.length === 0 ? (
                <EmptyState
                  icon={MapPin}
                  title="Nenhuma cidade neste destino"
                  description="Adicione uma cidade em rascunho para enviar as 5 fotos HD de pontos turísticos e depois publicar."
                  action={{ label: 'Adicionar Cidade', onClick: openCreateCity, icon: Plus }}
                />
              ) : (
                <div className="space-y-5">
                  {selectedDetail.cities.map((city) => {
                    const originals = city.images.filter((img) => img.variant === 'ORIGINAL');
                    const bySlot = new Map<number, AdminSpotImage>();
                    for (const img of originals) {
                      bySlot.set(img.sortOrder, img);
                    }
                    const hasAllFive = city.originalImageCount === PUBLISHED_CITY_IMAGE_COUNT;

                    return (
                      <Card
                        key={city.id}
                        className="bg-white border border-slate-200/90 shadow-2xs rounded-xl overflow-hidden"
                      >
                        {/* City header */}
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 font-mono">
                                #{city.sortOrder}
                              </span>
                              <h3 className="font-bold text-slate-900 text-sm">{city.name}</h3>
                              <span className="font-mono text-[10px] text-slate-500">/{city.slug}</span>
                              <StatusBadge status={city.status} />
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  hasAllFive
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {city.originalImageCount} / {PUBLISHED_CITY_IMAGE_COUNT} fotos HD
                              </span>
                            </div>
                            {city.summary && (
                              <p className="text-[11px] text-slate-500">{city.summary}</p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => handleToggleCityStatus(city)}
                              className={`text-xs h-7.5 cursor-pointer ${
                                city.status === 'PUBLISHED'
                                  ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={
                                city.status === 'DRAFT' && !hasAllFive
                                  ? 'Requer exatamente 5 fotos HD originais para publicar'
                                  : undefined
                              }
                            >
                              {city.status === 'PUBLISHED' ? (
                                <>
                                  <EyeOff className="w-3 h-3 mr-1" />
                                  Despublicar
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Publicar Cidade
                                </>
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => openEditCity(city)}
                              className="text-xs h-7.5 border-slate-200 cursor-pointer"
                            >
                              <Edit className="w-3 h-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isMutating}
                              onClick={() => handleDeleteCity(city)}
                              className="text-xs h-7.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        {/* 5-Slot HD Photo Grid */}
                        <CardContent className="p-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                            {SLOTS.map((slot) => {
                              const img = bySlot.get(slot);
                              if (!img) {
                                return (
                                  <div
                                    key={slot}
                                    className="border border-dashed border-slate-300 rounded-xl p-4 flex flex-col items-center justify-center text-center bg-slate-50/50 min-h-[210px] gap-2"
                                  >
                                    <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                                      <ImagePlus className="w-4 h-4" />
                                    </div>
                                    <div className="text-xs font-bold text-slate-700">Slot #{slot} vazio</div>
                                    <p className="text-[10px] text-slate-400">
                                      JPEG, PNG ou WebP HD (máx. 25 MB)
                                    </p>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isMutating}
                                      onClick={() => openUploadImage(city, slot)}
                                      className="text-[11px] h-7.5 mt-1 border-[#001F5B]/30 text-[#001F5B] hover:bg-[#001F5B] hover:text-white cursor-pointer"
                                    >
                                      <Upload className="w-3 h-3 mr-1" />
                                      Enviar Foto #{slot}
                                    </Button>
                                  </div>
                                );
                              }

                              return (
                                <div
                                  key={slot}
                                  className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col justify-between"
                                >
                                  <div>
                                    <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={img.url}
                                        alt={img.altText}
                                        className="w-full h-full object-cover"
                                      />
                                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-bold font-mono">
                                        #{img.sortOrder}
                                      </span>
                                      <a
                                        href={img.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="absolute top-2 right-2 p-1.5 rounded-md bg-white/90 text-slate-700 hover:text-[#001F5B] shadow-xs"
                                        title="Abrir foto original em nova aba"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                      </a>
                                    </div>
                                    <div className="p-3 space-y-1">
                                      <div className="font-bold text-xs text-slate-900 truncate" title={img.spotName}>
                                        {img.spotName}
                                      </div>
                                      <p className="text-[11px] text-slate-500 line-clamp-2" title={img.altText}>
                                        {img.altText}
                                      </p>
                                      <div className="pt-1 flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-400">
                                        <span>
                                          {img.width}×{img.height}
                                        </span>
                                        <span>·</span>
                                        <span>{formatBytes(img.bytes)}</span>
                                        <span>·</span>
                                        <span>{img.mimeType.replace('image/', '').toUpperCase()}</span>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="px-3 py-2 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-1">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      disabled={isMutating}
                                      onClick={() => openUploadImage(city, slot, img)}
                                      className="text-[10px] h-7 px-2 border-slate-200 cursor-pointer"
                                      title="Reenviar foto neste mesmo sortOrder (substitui o arquivo)"
                                    >
                                      <Upload className="w-3 h-3 mr-1" />
                                      Substituir
                                    </Button>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        disabled={isMutating}
                                        onClick={() => openEditImage(img)}
                                        className="text-[10px] h-7 px-2 text-slate-600 hover:text-[#001F5B] cursor-pointer"
                                        title="Editar ponto, altText ou trocar ordem (1–5)"
                                      >
                                        <ArrowLeftRight className="w-3 h-3 mr-1" />
                                        Editar
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        disabled={isMutating || city.status === 'PUBLISHED'}
                                        onClick={() => handleDeleteImage(city, img)}
                                        className="h-7 w-7 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                                        title={
                                          city.status === 'PUBLISHED'
                                            ? 'Despublique a cidade antes de remover uma foto'
                                            : 'Remover foto'
                                        }
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sheet: Create / Edit Destination */}
      <Sheet open={destSheetOpen} onOpenChange={setDestSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingDest ? 'Editar Destino (Image Bank)' : 'Novo Destino (Image Bank)'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              {editingDest
                ? 'Atualize os metadados do destino no banco de imagens.'
                : 'Todo destino nasce em rascunho (DRAFT). Publique após ter ao menos uma cidade publicada.'}
            </SheetDescription>
          </SheetHeader>

          {destFormError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {destFormError}
            </div>
          )}

          <form onSubmit={handleSaveDestination} className="space-y-4 pt-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Nome do Destino *</label>
              <Input
                required
                maxLength={120}
                placeholder="Ex: Rio de Janeiro"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">País *</label>
              <Input
                required
                maxLength={80}
                placeholder="Ex: Brasil"
                value={destCountry}
                onChange={(e) => setDestCountry(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700">Slug (opcional)</label>
                <button
                  type="button"
                  onClick={() => setDestSlug(slugifyDestination(destName))}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#001F5B] hover:text-[#FF6A00] cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" />
                  Gerar do nome
                </button>
              </div>
              <Input
                maxLength={80}
                placeholder="ex: rio-de-janeiro (gerado automaticamente se vazio)"
                value={destSlug}
                onChange={(e) => setDestSlug(e.target.value)}
                className="h-9 text-xs bg-slate-50 font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Região</label>
              <Input
                maxLength={80}
                placeholder="Ex: Sudeste"
                value={destRegion}
                onChange={(e) => setDestRegion(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Resumo</label>
              <textarea
                rows={3}
                maxLength={2000}
                placeholder="Notas editoriais sobre o destino..."
                value={destSummary}
                onChange={(e) => setDestSummary(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDestSheetOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isMutating ? 'Salvando...' : editingDest ? 'Salvar Alterações' : 'Criar Destino'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Sheet: Create / Edit City */}
      <Sheet open={citySheetOpen} onOpenChange={setCitySheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingCity ? 'Editar Cidade' : 'Nova Cidade'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              {editingCity
                ? 'Atualize os dados da cidade no Image Bank.'
                : 'A cidade nasce em DRAFT e aceita até 5 fotos HD. Publicar exige exatamente 5 fotos.'}
            </SheetDescription>
          </SheetHeader>

          {cityFormError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {cityFormError}
            </div>
          )}

          <form onSubmit={handleSaveCity} className="space-y-4 pt-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Nome da Cidade *</label>
              <Input
                required
                maxLength={120}
                placeholder="Ex: Rio de Janeiro"
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Slug</label>
                  <button
                    type="button"
                    onClick={() => setCitySlug(slugifyDestination(cityName))}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#001F5B] hover:text-[#FF6A00] cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    Gerar
                  </button>
                </div>
                <Input
                  maxLength={80}
                  placeholder="ex: rio-de-janeiro"
                  value={citySlug}
                  onChange={(e) => setCitySlug(e.target.value)}
                  className="h-9 text-xs bg-slate-50 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Ordem (sortOrder)</label>
                <Input
                  type="number"
                  min={0}
                  placeholder="Automático"
                  value={citySortOrder}
                  onChange={(e) => setCitySortOrder(e.target.value)}
                  className="h-9 text-xs bg-slate-50"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Resumo</label>
              <textarea
                rows={3}
                maxLength={2000}
                placeholder="Descrição opcional da cidade..."
                value={citySummary}
                onChange={(e) => setCitySummary(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCitySheetOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isMutating ? 'Salvando...' : editingCity ? 'Salvar Alterações' : 'Criar Cidade'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Sheet: Upload / Replace Spot Image */}
      <Sheet open={uploadSheetOpen} onOpenChange={setUploadSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              Enviar Foto HD — Slot #{uploadSortOrder}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Cidade: <strong>{uploadTargetCity?.name}</strong>. Reenviar em um slot ocupado substitui a foto anterior.
            </SheetDescription>
          </SheetHeader>

          {uploadFormError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {uploadFormError}
            </div>
          )}

          <form onSubmit={handleUploadImage} className="space-y-4 pt-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Arquivo de Imagem (JPEG, PNG ou WebP) *</label>
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="h-10 text-xs bg-slate-50 file:mr-3 file:py-1 file:px-2.5 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-[#001F5B] file:text-white cursor-pointer"
              />
              {uploadFile && (
                <p className="text-[11px] text-slate-500">
                  Selecionado: <strong>{uploadFile.name}</strong> ({formatBytes(uploadFile.size)})
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Posição (sortOrder 1 a 5) *</label>
              <select
                value={uploadSortOrder}
                onChange={(e) => setUploadSortOrder(Number(e.target.value))}
                className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    Slot #{s} {s === 1 ? '(Capa principal)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Ponto Turístico (spotName) *</label>
              <Input
                required
                maxLength={160}
                placeholder="Ex: Cristo Redentor"
                value={uploadSpotName}
                onChange={(e) => setUploadSpotName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Texto Alternativo (altText) *</label>
              <textarea
                required
                rows={3}
                maxLength={300}
                placeholder="Ex: Cristo Redentor no Corcovado ao entardecer"
                value={uploadAltText}
                onChange={(e) => setUploadAltText(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setUploadSheetOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isMutating ? 'Enviando...' : 'Enviar Foto HD'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Sheet: Edit Image Metadata & SortOrder */}
      <Sheet open={editImageSheetOpen} onOpenChange={setEditImageSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 overflow-y-auto">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              Editar Metadados / Posição da Foto
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Não altera o arquivo binário. Se o novo sortOrder já estiver ocupado, as duas fotos trocam de posição automaticamente.
            </SheetDescription>
          </SheetHeader>

          {editImageFormError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
              {editImageFormError}
            </div>
          )}

          <form onSubmit={handleSaveImageMetadata} className="space-y-4 pt-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Posição (sortOrder 1 a 5)</label>
              <select
                value={editImageSortOrder}
                onChange={(e) => setEditImageSortOrder(Number(e.target.value))}
                className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    Slot #{s} {s === 1 ? '(Capa principal)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Ponto Turístico (spotName) *</label>
              <Input
                required
                maxLength={160}
                value={editImageSpotName}
                onChange={(e) => setEditImageSpotName(e.target.value)}
                className="h-9 text-xs bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Texto Alternativo (altText) *</label>
              <textarea
                required
                rows={3}
                maxLength={300}
                value={editImageAltText}
                onChange={(e) => setEditImageAltText(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <SheetFooter className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditImageSheetOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isMutating}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isMutating ? 'Salvando...' : 'Salvar Metadados'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
