'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  listPurchases,
  getPurchaseDetails,
  listProducts,
  createProduct,
  updateProduct,
  deactivateProduct,
  listCoupons,
  createCoupon,
  updateCoupon,
  deactivateCoupon,
  getBillingKPIs,
  ITINERARY_DURATION_PRICING_TIERS,
  resolveDurationPricingTier,
  Purchase,
  PurchaseListFilters,
  PurchaseStatus,
  Product,
  ProductType,
  Coupon,
  DiscountType,
  BillingKPIs,
} from '@/services/billing.service';
import {
  unlockPremium,
  lockPremium,
  getTripDetails,
  getTripDaysCount,
  listUsersForSelection,
  Trip,
} from '@/services/trips.service';
import { User } from '@/services/users.service';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/admin/page-header';
import { MetricCard } from '@/components/admin/metric-card';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';

import {
  CreditCard,
  CheckCircle2,
  TrendingUp,
  ShoppingBag,
  Lock,
  Loader2,
  AlertTriangle,
  Tag,
  Plus,
  Coins,
  Receipt,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Pencil,
  Ban,
  RotateCcw,
  CalendarDays,
  Info,
  ExternalLink,
} from 'lucide-react';

type BillingTab = 'purchases' | 'coupons' | 'products';

const PRODUCT_TYPE_OPTIONS: Array<{ value: ProductType; label: string }> = [
  { value: 'ITINERARY_FULL_ACCESS', label: 'ITINERARY_FULL_ACCESS (Acesso Completo)' },
  { value: 'AI_CREDITS', label: 'AI_CREDITS (Créditos IA)' },
  { value: 'PREMIUM_TEMPLATE', label: 'PREMIUM_TEMPLATE (Modelo Premium)' },
];

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: 'PIX',
  CARD: 'Cartão',
  APPLE_PAY: 'Apple Pay',
  GOOGLE_PAY: 'Google Pay',
  MOCK: 'Mock (Teste)',
};

function formatCurrency(amount?: number | string | null): string {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (numeric === undefined || numeric === null || !Number.isFinite(numeric)) {
    return 'R$ 0,00';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(numeric);
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateOnly(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR');
}

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function resolvePurchaseTripDays(
  associatedTrip: Trip | null,
  purchase: Purchase | null,
): number | null {
  if (associatedTrip) {
    const days = getTripDaysCount(associatedTrip);
    if (days && days > 0) return days;
  }
  const startRaw = purchase?.trip?.startDate;
  const endRaw = purchase?.trip?.endDate;
  if (startRaw && endRaw) {
    const start = new Date(startRaw);
    const end = new Date(endRaw);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      const startUtc = Date.UTC(
        start.getUTCFullYear(),
        start.getUTCMonth(),
        start.getUTCDate(),
      );
      const endUtc = Date.UTC(
        end.getUTCFullYear(),
        end.getUTCMonth(),
        end.getUTCDate(),
      );
      const diffDays = Math.floor((endUtc - startUtc) / 86_400_000);
      return Math.max(1, diffDays + 1);
    }
  }
  return null;
}

export default function BillingAdminPage() {
  const [activeTab, setActiveTab] = useState<BillingTab>('purchases');

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [kpis, setKpis] = useState<BillingKPIs>({
    totalPurchases: 0,
    paidPurchases: 0,
    pendingPurchases: 0,
    totalRevenue: 0,
    monthRevenue: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // State Management
  const [isLoading, setIsLoading] = useState(true);
  const [isKpiLoading, setIsKpiLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [userIdFilter, setUserIdFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PurchaseStatus>('ALL');
  const [productIdFilter, setProductIdFilter] = useState('ALL');

  // Detail Drawer
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [associatedTrip, setAssociatedTrip] = useState<Trip | null>(null);

  // Coupon Modal (Create & Edit)
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponType, setCouponType] = useState<DiscountType>('PERCENTAGE');
  const [couponValue, setCouponValue] = useState('');
  const [couponProductType, setCouponProductType] = useState<ProductType>('ITINERARY_FULL_ACCESS');
  const [couponStartsAt, setCouponStartsAt] = useState('');
  const [couponExpiresAt, setCouponExpiresAt] = useState('');
  const [couponActive, setCouponActive] = useState(true);
  const [isSavingCoupon, setIsSavingCoupon] = useState(false);
  const [couponFormError, setCouponFormError] = useState<string | null>(null);
  const [togglingCouponId, setTogglingCouponId] = useState<string | null>(null);

  // Product Modal (Create & Edit)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productName, setProductName] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [productType, setProductType] = useState<ProductType>('ITINERARY_FULL_ACCESS');
  const [productPrice, setProductPrice] = useState('');
  const [productActive, setProductActive] = useState(true);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [productFormError, setProductFormError] = useState<string | null>(null);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);

  const loadKPIs = useCallback(async () => {
    setIsKpiLoading(true);
    try {
      const data = await getBillingKPIs();
      setKpis(data);
    } catch (err) {
      console.error('Error fetching billing KPIs:', err);
    } finally {
      setIsKpiLoading(false);
    }
  }, []);

  const loadCatalogData = useCallback(async () => {
    try {
      const [prodsData, coupData, usersData] = await Promise.all([
        listProducts().catch(() => []),
        listCoupons().catch(() => []),
        listUsersForSelection().catch(() => []),
      ]);
      setProducts(prodsData);
      setCoupons(coupData);
      setUsers(usersData);
    } catch (err) {
      console.error('Error fetching catalog data:', err);
    }
  }, []);

  const loadPurchases = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filters: PurchaseListFilters = {
        page: currentPage,
        limit: 10,
      };

      if (statusFilter !== 'ALL') filters.status = statusFilter;
      if (userIdFilter !== 'ALL') filters.userId = userIdFilter;
      if (productIdFilter !== 'ALL') filters.productId = productIdFilter;

      const response = await listPurchases(filters);
      setPurchases(response.data);
      setMeta(response.meta);
    } catch (err) {
      console.error('Error fetching purchases:', err);
      setError('Não foi possível carregar o histórico de transações.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, statusFilter, userIdFilter, productIdFilter]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const [kpiData, prodsData, coupData, usersData] = await Promise.all([
          getBillingKPIs().catch(() => null),
          listProducts().catch(() => []),
          listCoupons().catch(() => []),
          listUsersForSelection().catch(() => []),
        ]);
        if (cancelled) return;
        if (kpiData) setKpis(kpiData);
        setProducts(prodsData);
        setCoupons(coupData);
        setUsers(usersData);
      } finally {
        if (!cancelled) setIsKpiLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'purchases') return;
    let cancelled = false;

    const run = async () => {
      try {
        const filters: PurchaseListFilters = {
          page: currentPage,
          limit: 10,
        };
        if (statusFilter !== 'ALL') filters.status = statusFilter;
        if (userIdFilter !== 'ALL') filters.userId = userIdFilter;
        if (productIdFilter !== 'ALL') filters.productId = productIdFilter;

        const response = await listPurchases(filters);
        if (cancelled) return;
        setPurchases(response.data);
        setMeta(response.meta);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        console.error('Error fetching purchases:', err);
        setError('Não foi possível carregar o histórico de transações.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [activeTab, currentPage, statusFilter, userIdFilter, productIdFilter]);

  // View purchase details
  const handleOpenDetails = async (purchaseId: string) => {
    setIsDetailsOpen(true);
    setSelectedPurchase(null);
    setAssociatedTrip(null);
    try {
      const details = await getPurchaseDetails(purchaseId);
      setSelectedPurchase(details);
      if (details.tripId) {
        const tripData = await getTripDetails(details.tripId).catch(() => null);
        setAssociatedTrip(tripData);
      }
    } catch (err) {
      console.error('Error loading purchase details:', err);
    }
  };

  const handleUnlockTrip = async (tripId: string) => {
    setIsActionLoading(true);
    try {
      await unlockPremium(tripId);
      alert('Roteiro desbloqueado com sucesso!');
      if (selectedPurchase) {
        await handleOpenDetails(selectedPurchase.id);
      }
    } catch (err) {
      console.error('Error unlocking trip:', err);
      alert('Erro ao desbloquear o roteiro.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleLockTrip = async (tripId: string) => {
    const confirmed = window.confirm(
      'Deseja revogar o acesso Full Access (Premium) deste roteiro?',
    );
    if (!confirmed) return;

    setIsActionLoading(true);
    try {
      await lockPremium(tripId);
      alert('Acesso Full Access revogado com sucesso.');
      if (selectedPurchase) {
        await handleOpenDetails(selectedPurchase.id);
      }
    } catch (err) {
      console.error('Error locking trip:', err);
      alert('Erro ao revogar o acesso do roteiro.');
    } finally {
      setIsActionLoading(false);
    }
  };

  // Coupon create/edit helpers
  const openCreateCouponModal = () => {
    setEditingCoupon(null);
    setCouponCode('');
    setCouponType('PERCENTAGE');
    setCouponValue('');
    setCouponProductType('ITINERARY_FULL_ACCESS');
    setCouponStartsAt('');
    setCouponExpiresAt('');
    setCouponActive(true);
    setCouponFormError(null);
    setIsCouponModalOpen(true);
  };

  const openEditCouponModal = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setCouponCode(coupon.code);
    setCouponType(coupon.discountType);
    setCouponValue(String(coupon.discountValue));
    setCouponProductType(coupon.productType || 'ITINERARY_FULL_ACCESS');
    setCouponStartsAt(toDateInputValue(coupon.startsAt));
    setCouponExpiresAt(toDateInputValue(coupon.expiresAt));
    setCouponActive(coupon.active);
    setCouponFormError(null);
    setIsCouponModalOpen(true);
  };

  const handleSaveCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericValue = Number(couponValue);
    if (!couponCode.trim() || !Number.isFinite(numericValue) || numericValue < 0.01) {
      setCouponFormError('Informe um código válido e um valor de desconto maior que zero.');
      return;
    }

    setIsSavingCoupon(true);
    setCouponFormError(null);

    try {
      const startsAtIso = couponStartsAt ? `${couponStartsAt}T00:00:00.000Z` : undefined;
      const expiresAtIso = couponExpiresAt ? `${couponExpiresAt}T23:59:59.999Z` : undefined;

      if (editingCoupon) {
        await updateCoupon(editingCoupon.id, {
          code: couponCode.toUpperCase().trim(),
          discountType: couponType,
          discountValue: numericValue,
          productType: couponProductType,
          startsAt: startsAtIso ?? (editingCoupon.startsAt ? null : undefined),
          expiresAt: expiresAtIso ?? (editingCoupon.expiresAt ? null : undefined),
          active: couponActive,
        });
      } else {
        await createCoupon({
          code: couponCode.toUpperCase().trim(),
          discountType: couponType,
          discountValue: numericValue,
          productType: couponProductType,
          ...(startsAtIso ? { startsAt: startsAtIso } : {}),
          ...(expiresAtIso ? { expiresAt: expiresAtIso } : {}),
          active: true,
        });
      }

      setIsCouponModalOpen(false);
      setEditingCoupon(null);
      await loadCatalogData();
    } catch (err) {
      console.error('Error saving coupon:', err);
      setCouponFormError(
        editingCoupon
          ? 'Não foi possível atualizar o cupom. Verifique os campos informados.'
          : 'Não foi possível criar o cupom. Verifique se o código já existe.',
      );
    } finally {
      setIsSavingCoupon(false);
    }
  };

  const handleToggleCouponActive = async (coupon: Coupon) => {
    if (coupon.active) {
      const confirmed = window.confirm(
        `Deseja desativar o cupom ${coupon.code}? Ele deixará de funcionar imediatamente no checkout.`,
      );
      if (!confirmed) return;
    }

    setTogglingCouponId(coupon.id);
    try {
      if (coupon.active) {
        await deactivateCoupon(coupon.id);
      } else {
        await updateCoupon(coupon.id, { active: true });
      }
      await loadCatalogData();
    } catch (err) {
      console.error('Error toggling coupon status:', err);
      alert('Erro ao alterar o status do cupom.');
    } finally {
      setTogglingCouponId(null);
    }
  };

  // Product create/edit helpers
  const openCreateProductModal = () => {
    setEditingProduct(null);
    setProductName('');
    setProductDescription('');
    setProductType('ITINERARY_FULL_ACCESS');
    setProductPrice('');
    setProductActive(true);
    setProductFormError(null);
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product);
    setProductName(product.name);
    setProductDescription(product.description || '');
    setProductType(product.type);
    setProductPrice(String(product.price));
    setProductActive(product.active);
    setProductFormError(null);
    setIsProductModalOpen(true);
  };

  const handleSaveProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(productPrice);
    if (!productName.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setProductFormError('Informe o nome do produto e um preço válido em reais (R$).');
      return;
    }

    setIsSavingProduct(true);
    setProductFormError(null);

    try {
      const trimmedDescription = productDescription.trim();

      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: productName.trim(),
          ...(trimmedDescription ? { description: trimmedDescription } : {}),
          type: productType,
          price: numericPrice,
          currency: 'BRL',
          active: productActive,
        });
      } else {
        await createProduct({
          name: productName.trim(),
          ...(trimmedDescription ? { description: trimmedDescription } : {}),
          type: productType,
          price: numericPrice,
          currency: 'BRL',
        });
      }

      setIsProductModalOpen(false);
      setEditingProduct(null);
      await loadCatalogData();
    } catch (err) {
      console.error('Error saving product:', err);
      setProductFormError(
        editingProduct
          ? 'Não foi possível atualizar o produto.'
          : 'Não foi possível criar o produto no catálogo.',
      );
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    if (product.active) {
      const confirmed = window.confirm(
        `Deseja desativar o produto "${product.name}"?`,
      );
      if (!confirmed) return;
    }

    setTogglingProductId(product.id);
    try {
      if (product.active) {
        await deactivateProduct(product.id);
      } else {
        await updateProduct(product.id, { active: true });
      }
      await loadCatalogData();
    } catch (err) {
      console.error('Error toggling product status:', err);
      alert('Erro ao alterar o status do produto.');
    } finally {
      setTogglingProductId(null);
    }
  };

  const hasActiveFilters = Boolean(
    userIdFilter !== 'ALL' || statusFilter !== 'ALL' || productIdFilter !== 'ALL',
  );

  const resetFilters = () => {
    setUserIdFilter('ALL');
    setStatusFilter('ALL');
    setProductIdFilter('ALL');
    setCurrentPage(1);
    setIsLoading(true);
  };

  const selectedTripDays = resolvePurchaseTripDays(associatedTrip, selectedPurchase);
  const selectedTripTier =
    selectedTripDays !== null ? resolveDurationPricingTier(selectedTripDays) : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        category="COMERCIAL & OPERAÇÕES"
        title="Gestão Comercial, Compras & Cupons"
        subtitle="Acompanhamento financeiro em tempo real, catálogo de produtos e cupons de desconto 2GO"
        breadcrumbs={[
          { label: 'Comercial', href: '/billing' },
          { label: 'Compras & Cupons' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void loadKPIs();
                void loadPurchases();
                void loadCatalogData();
              }}
              disabled={isLoading || isKpiLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 mr-1.5 ${
                  isLoading || isKpiLoading ? 'animate-spin text-[#001F5B]' : ''
                }`}
              />
              Atualizar
            </Button>
          </div>
        }
      />

      {/* 4 Financial KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="FATURAMENTO TOTAL"
          value={formatCurrency(kpis.totalRevenue)}
          subtitle="Receita acumulada confirmada"
          icon={Coins}
        />
        <MetricCard
          title="FATURAMENTO DO MÊS"
          value={formatCurrency(kpis.monthRevenue)}
          subtitle="Receita bruta no mês vigente"
          icon={TrendingUp}
        />
        <MetricCard
          title="COMPRAS APROVADAS"
          value={kpis.paidPurchases}
          subtitle="Transações pagas com sucesso"
          icon={CheckCircle2}
        />
        <MetricCard
          title="COMPRAS PENDENTES"
          value={kpis.pendingPurchases}
          subtitle="Aguardando confirmação de pagamento"
          icon={CreditCard}
        />
      </div>

      {/* Tabs Section */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          const nextTab = val as BillingTab;
          if (nextTab === 'purchases' && activeTab !== 'purchases') {
            setIsLoading(true);
          }
          setActiveTab(nextTab);
        }}
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList className="bg-white p-1 border border-slate-200/90 rounded-xl shadow-2xs">
            <TabsTrigger value="purchases" className="text-xs font-semibold px-4 py-1.5">
              Histórico de Compras ({meta.total || purchases.length})
            </TabsTrigger>
            <TabsTrigger value="products" className="text-xs font-semibold px-4 py-1.5">
              Produtos ({products.length})
            </TabsTrigger>
            <TabsTrigger value="coupons" className="text-xs font-semibold px-4 py-1.5">
              Cupons de Desconto ({coupons.length})
            </TabsTrigger>
          </TabsList>

          {activeTab === 'coupons' && (
            <Button
              size="sm"
              onClick={openCreateCouponModal}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Novo Cupom de Desconto
            </Button>
          )}

          {activeTab === 'products' && (
            <Button
              size="sm"
              onClick={openCreateProductModal}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Novo Produto no Catálogo
            </Button>
          )}
        </div>

        {/* Tab 1: Purchases */}
        <TabsContent value="purchases" className="space-y-4">
          <FilterBar hasActiveFilters={hasActiveFilters} onResetFilters={resetFilters}>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | PurchaseStatus);
                setCurrentPage(1);
                setIsLoading(true);
              }}
              className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
            >
              <option value="ALL">Todos os Status de Pagamento</option>
              <option value="PAID">PAID (Pago)</option>
              <option value="PENDING">PENDING (Pendente)</option>
              <option value="CANCELLED">CANCELLED (Cancelado)</option>
              <option value="REFUNDED">REFUNDED (Reembolsado)</option>
              <option value="EXPIRED">EXPIRED (Expirado)</option>
              <option value="CHARGEBACK">CHARGEBACK (Estorno / Contestação)</option>
            </select>

            <select
              value={productIdFilter}
              onChange={(e) => {
                setProductIdFilter(e.target.value);
                setCurrentPage(1);
                setIsLoading(true);
              }}
              className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
            >
              <option value="ALL">Todos os Produtos</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={userIdFilter}
              onChange={(e) => {
                setUserIdFilter(e.target.value);
                setCurrentPage(1);
                setIsLoading(true);
              }}
              className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700 max-w-[200px]"
            >
              <option value="ALL">Todos os Clientes</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName || u.email}
                </option>
              ))}
            </select>
          </FilterBar>

          {error && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadPurchases()}
                className="h-7 text-xs bg-white border-rose-200 text-rose-700 hover:bg-rose-100"
              >
                Tentar novamente
              </Button>
            </div>
          )}

          <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
                  <tr>
                    <th className="px-4 py-3">ID Transação</th>
                    <th className="px-4 py-3">Cliente / Comprador</th>
                    <th className="px-4 py-3">Produto & Cupom</th>
                    <th className="px-4 py-3">Pagamento</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 font-mono">Valor Total</th>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                        Carregando histórico de compras...
                      </td>
                    </tr>
                  ) : purchases.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-0">
                        <EmptyState
                          icon={Receipt}
                          title="Nenhuma compra registrada"
                          description="Não foram encontradas transações com os filtros selecionados."
                          action={
                            hasActiveFilters
                              ? { label: 'Limpar Filtros', onClick: resetFilters }
                              : undefined
                          }
                        />
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => {
                      const payable = p.finalAmount ?? p.amount;
                      const methodLabel = p.paymentMethod
                        ? PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod
                        : '—';

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                            {p.id.substring(0, 8)}...
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {p.user?.fullName || 'Cliente 2GO'}
                            </div>
                            <div className="text-[11px] text-slate-500">{p.user?.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">
                              {p.product?.name || 'Acesso Roteiro 2GO'}
                            </div>
                            {p.coupon && (
                              <div className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-blue-50 text-[#001F5B] text-[10px] font-mono font-semibold">
                                <Tag className="w-2.5 h-2.5" />
                                {p.coupon.code}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">{methodLabel}</div>
                            {p.provider && (
                              <div className="text-[10px] text-slate-400 font-mono uppercase">
                                {p.provider}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={p.status} />
                          </td>
                          <td className="px-4 py-3 font-sans">
                            <div className="font-bold text-slate-900">
                              {formatCurrency(payable)}
                            </div>
                            {p.discountAmount > 0 && (
                              <div className="text-[10px] text-emerald-600 font-medium">
                                -{formatCurrency(p.discountAmount)} (de{' '}
                                {formatCurrency(p.originalAmount)})
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-[11px]">
                            {formatDateOnly(p.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleOpenDetails(p.id)}
                              className="text-xs h-7 px-2.5 border-slate-200 text-[#001F5B] hover:bg-[#001F5B] hover:text-white transition-colors font-semibold flex items-center gap-1 ml-auto cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Detalhes
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/40 text-xs text-slate-600">
              <div>
                Mostrando <b>{purchases.length}</b> de <b>{meta.total}</b> registros (Página{' '}
                {meta.page} de {meta.totalPages || 1})
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() => {
                    setCurrentPage((prev) => Math.max(prev - 1, 1));
                    setIsLoading(true);
                  }}
                  className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= meta.totalPages || isLoading}
                  onClick={() => {
                    setCurrentPage((prev) => prev + 1);
                    setIsLoading(true);
                  }}
                  className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
                >
                  Próxima
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Products */}
        <TabsContent value="products" className="space-y-4">
          {/* Read-only Duration-based Pricing Tiers Card */}
          <Card className="bg-white border border-slate-200/90 shadow-2xs rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                  <CalendarDays className="w-4 h-4 text-[#FF6A00]" />
                  Tabela de Preços por Duração — ITINERARY_FULL_ACCESS
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  No checkout de acesso completo ao roteiro, o Core calcula o preço de lista
                  automaticamente pela duração da viagem em dias (ignorando o preço nominal do
                  catálogo). Cupons incidem sobre o valor da faixa.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200 shrink-0 self-start sm:self-auto">
                <Lock className="w-3 h-3" />
                Somente leitura • Core
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {ITINERARY_DURATION_PRICING_TIERS.map((tier) => (
                <div
                  key={tier.tier}
                  className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                      {tier.tier}
                    </div>
                    <div className="text-sm font-semibold text-slate-800 mt-0.5">{tier.label}</div>
                    <div className="text-[11px] text-slate-500">{tier.rangeLabel} de roteiro</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-[#001F5B] font-sans">
                      {formatCurrency(tier.amount)}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{tier.currency}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
            {products.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="Nenhum produto no catálogo"
                description="Crie o primeiro produto para disponibilizar no checkout 2GO."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
                    <tr>
                      <th className="px-4 py-3">Nome do Produto</th>
                      <th className="px-4 py-3">Tipo de Produto</th>
                      <th className="px-4 py-3">Preço no Catálogo</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {products.map((p) => {
                      const isItineraryFullAccess = p.type === 'ITINERARY_FULL_ACCESS';
                      const isToggling = togglingProductId === p.id;

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{p.name}</div>
                            {p.description && (
                              <div className="text-[11px] text-slate-500 max-w-xs truncate">
                                {p.description}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">{p.type}</td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">
                              {formatCurrency(p.price)}
                            </div>
                            {isItineraryFullAccess && (
                              <div className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200/70 text-amber-800 text-[10px] font-medium">
                                <Info className="w-2.5 h-2.5 shrink-0" />
                                Checkout usa faixa por dias (R$ 99,90 – R$ 139,90)
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={p.active ? 'ACTIVE' : 'INACTIVE'} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditProductModal(p)}
                                className="h-7 px-2.5 text-xs border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3 mr-1" />
                                Editar
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isToggling}
                                onClick={() => void handleToggleProductActive(p)}
                                className={
                                  p.active
                                    ? 'h-7 px-2.5 text-xs border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer'
                                    : 'h-7 px-2.5 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                                }
                              >
                                {isToggling ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : p.active ? (
                                  <>
                                    <Ban className="w-3 h-3 mr-1" />
                                    Desativar
                                  </>
                                ) : (
                                  <>
                                    <RotateCcw className="w-3 h-3 mr-1" />
                                    Reativar
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>

        {/* Tab 3: Coupons */}
        <TabsContent value="coupons" className="space-y-4">
          <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
            {coupons.length === 0 ? (
              <EmptyState
                icon={Tag}
                title="Nenhum cupom cadastrado"
                description="Crie cupons de desconto para ações de marketing e remarketing."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
                    <tr>
                      <th className="px-4 py-3">Código do Cupom</th>
                      <th className="px-4 py-3">Tipo de Desconto</th>
                      <th className="px-4 py-3">Valor do Desconto</th>
                      <th className="px-4 py-3">Produto Alvo</th>
                      <th className="px-4 py-3">Vigência</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {coupons.map((c) => {
                      const isToggling = togglingCouponId === c.id;
                      const validityLabel =
                        c.startsAt || c.expiresAt
                          ? `${c.startsAt ? formatDateOnly(c.startsAt) : 'Início livre'} → ${
                              c.expiresAt ? formatDateOnly(c.expiresAt) : 'Sem expiração'
                            }`
                          : 'Sem restrição de data';

                      return (
                        <tr key={c.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-mono font-bold text-[#001F5B]">
                            {c.code}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-700">
                            {c.discountType === 'PERCENTAGE'
                              ? 'Porcentagem (%)'
                              : 'Valor Fixo (R$)'}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {c.discountType === 'PERCENTAGE'
                              ? `${c.discountValue}%`
                              : formatCurrency(c.discountValue)}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                            {c.productType || 'ITINERARY_FULL_ACCESS'}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-slate-500">
                            {validityLabel}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={c.active ? 'ACTIVE' : 'INACTIVE'} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditCouponModal(c)}
                                className="h-7 px-2.5 text-xs border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3 mr-1" />
                                Editar
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isToggling}
                                onClick={() => void handleToggleCouponActive(c)}
                                className={
                                  c.active
                                    ? 'h-7 px-2.5 text-xs border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer'
                                    : 'h-7 px-2.5 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                                }
                              >
                                {isToggling ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : c.active ? (
                                  <>
                                    <Ban className="w-3 h-3 mr-1" />
                                    Desativar
                                  </>
                                ) : (
                                  <>
                                    <RotateCcw className="w-3 h-3 mr-1" />
                                    Reativar
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Sheet: Purchase Details */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto"
        >
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              Detalhes da Transação
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Informações financeiras do checkout, cupom aplicado e vinculação com roteiro.
            </SheetDescription>
          </SheetHeader>

          {selectedPurchase ? (
            <div className="space-y-4 pt-2 text-xs">
              {/* Financial Summary */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">
                    ID Compra
                  </span>
                  <span className="font-mono text-slate-900 font-semibold text-[11px] break-all text-right">
                    {selectedPurchase.id}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">
                    Status
                  </span>
                  <StatusBadge status={selectedPurchase.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">
                    Produto
                  </span>
                  <span className="font-semibold text-slate-800 text-right">
                    {selectedPurchase.product?.name || 'Acesso Roteiro 2GO'}
                  </span>
                </div>
                <div className="border-t border-slate-200/70 pt-2 space-y-1">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Valor original</span>
                    <span className="font-medium">
                      {formatCurrency(selectedPurchase.originalAmount)}
                    </span>
                  </div>
                  {selectedPurchase.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>Desconto aplicado</span>
                      <span className="font-semibold">
                        -{formatCurrency(selectedPurchase.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-bold uppercase text-slate-500 font-mono">
                      Valor Final ({selectedPurchase.currency || 'BRL'})
                    </span>
                    <span className="font-bold text-slate-900 text-sm">
                      {formatCurrency(selectedPurchase.finalAmount ?? selectedPurchase.amount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment & Gateway Metadata */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-slate-400 font-mono block mb-1">
                  Pagamento & Gateway
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Método</span>
                  <span className="font-semibold text-slate-800">
                    {selectedPurchase.paymentMethod
                      ? PAYMENT_METHOD_LABELS[selectedPurchase.paymentMethod] ||
                        selectedPurchase.paymentMethod
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Provedor</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {selectedPurchase.provider || '—'}
                  </span>
                </div>
                {(selectedPurchase.providerPaymentId || selectedPurchase.mockPaymentId) && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 shrink-0">ID Gateway</span>
                    <span className="font-mono text-[11px] text-slate-700 break-all text-right">
                      {selectedPurchase.providerPaymentId || selectedPurchase.mockPaymentId}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Criada em</span>
                  <span className="text-slate-700">
                    {formatDateTime(selectedPurchase.createdAt)}
                  </span>
                </div>
                {selectedPurchase.paidAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Paga em</span>
                    <span className="text-emerald-700 font-medium">
                      {formatDateTime(selectedPurchase.paidAt)}
                    </span>
                  </div>
                )}
                {selectedPurchase.cancelledAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Cancelada em</span>
                    <span className="text-rose-700">
                      {formatDateTime(selectedPurchase.cancelledAt)}
                    </span>
                  </div>
                )}
                {selectedPurchase.expiredAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Expirada em</span>
                    <span className="text-rose-700">
                      {formatDateTime(selectedPurchase.expiredAt)}
                    </span>
                  </div>
                )}
                {selectedPurchase.refundedAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Reembolsada em</span>
                    <span className="text-purple-700">
                      {formatDateTime(selectedPurchase.refundedAt)}
                    </span>
                  </div>
                )}
                {selectedPurchase.chargebackAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Chargeback em</span>
                    <span className="text-purple-700 font-semibold">
                      {formatDateTime(selectedPurchase.chargebackAt)}
                    </span>
                  </div>
                )}
              </div>

              {/* Coupon Applied */}
              {selectedPurchase.coupon && (
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-200/70 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-[#001F5B] font-mono block">
                    Cupom Aplicado
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#001F5B]">
                      {selectedPurchase.coupon.code}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {selectedPurchase.coupon.discountType === 'PERCENTAGE'
                        ? `${selectedPurchase.coupon.discountValue}%`
                        : formatCurrency(selectedPurchase.coupon.discountValue)}
                    </span>
                  </div>
                </div>
              )}

              {/* Customer Info */}
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">
                    Cliente / Comprador
                  </span>
                  {selectedPurchase.user?.id && (
                    <Link
                      href={`/customers/${selectedPurchase.user.id}`}
                      className="text-[11px] font-semibold text-[#001F5B] hover:text-[#FF6A00] inline-flex items-center gap-1"
                    >
                      Ver 360° <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
                <p className="font-semibold text-slate-900">
                  {selectedPurchase.user?.fullName || 'Não informado'}
                </p>
                <p className="text-slate-500">{selectedPurchase.user?.email}</p>
              </div>

              {/* Linked Trip & Duration Pricing Tier */}
              {selectedPurchase.tripId && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-slate-400 font-mono">
                      Roteiro Vinculado
                    </span>
                    <Link
                      href={`/trips/${selectedPurchase.tripId}`}
                      className="text-[11px] font-semibold text-[#001F5B] hover:text-[#FF6A00] inline-flex items-center gap-1"
                    >
                      Abrir viagem <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <p className="font-semibold text-slate-900">
                    {associatedTrip?.destination ||
                      selectedPurchase.trip?.destination ||
                      selectedPurchase.trip?.title ||
                      selectedPurchase.tripId}
                  </p>
                  {selectedTripDays !== null && selectedTripTier && (
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
                      <span className="text-slate-500">
                        Duração / Faixa ({selectedTripDays}{' '}
                        {selectedTripDays === 1 ? 'dia' : 'dias'})
                      </span>
                      <span className="font-mono font-semibold text-[#001F5B]">
                        {selectedTripTier.tier} • {formatCurrency(selectedTripTier.amount)}
                      </span>
                    </div>
                  )}
                  {associatedTrip && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-500">Status Full Access:</span>
                      <StatusBadge
                        status={associatedTrip.premiumUnlockedAt ? 'PREMIUM' : 'FREE'}
                      />
                    </div>
                  )}
                  {associatedTrip && !associatedTrip.premiumUnlockedAt && (
                    <Button
                      size="sm"
                      onClick={() => void handleUnlockTrip(associatedTrip.id)}
                      disabled={isActionLoading}
                      className="w-full mt-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8 font-semibold cursor-pointer"
                    >
                      Desbloquear Full Access Manualmente
                    </Button>
                  )}
                  {associatedTrip && associatedTrip.premiumUnlockedAt && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleLockTrip(associatedTrip.id)}
                      disabled={isActionLoading}
                      className="w-full mt-2 border-rose-200 text-rose-600 hover:bg-rose-50 text-xs h-8 font-semibold cursor-pointer"
                    >
                      Revogar Full Access
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
              Carregando detalhes...
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Modal: Create / Edit Coupon */}
      <Sheet open={isCouponModalOpen} onOpenChange={setIsCouponModalOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto"
        >
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingCoupon ? `Editar Cupom ${editingCoupon.code}` : 'Criar Cupom de Desconto'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              {editingCoupon
                ? 'Atualize as regras, vigência ou status do cupom promocional.'
                : 'Cadastre um código promocional para o checkout 2GO.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSaveCouponSubmit(e)} className="space-y-4 pt-2">
            {couponFormError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {couponFormError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Código do Cupom *</label>
              <Input
                type="text"
                placeholder="Ex: PROMO2GO10"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50 uppercase font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Tipo de Desconto *</label>
              <select
                value={couponType}
                onChange={(e) => setCouponType(e.target.value as DiscountType)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-800"
              >
                <option value="PERCENTAGE">Porcentagem (%)</option>
                <option value="FIXED">Valor Fixo (R$)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                {couponType === 'PERCENTAGE'
                  ? 'Percentual de Desconto (%) *'
                  : 'Valor do Desconto (R$) *'}
              </label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                placeholder={couponType === 'PERCENTAGE' ? 'Ex: 15 (para 15%)' : 'Ex: 20.00'}
                value={couponValue}
                onChange={(e) => setCouponValue(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Tipo de Produto</label>
              <select
                value={couponProductType}
                onChange={(e) => setCouponProductType(e.target.value as ProductType)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-800 font-mono"
              >
                {PRODUCT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Início da Vigência</label>
                <Input
                  type="date"
                  value={couponStartsAt}
                  onChange={(e) => setCouponStartsAt(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Expira em</label>
                <Input
                  type="date"
                  value={couponExpiresAt}
                  onChange={(e) => setCouponExpiresAt(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
            </div>

            {editingCoupon && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={couponActive}
                  onChange={(e) => setCouponActive(e.target.checked)}
                  className="rounded border-slate-300 text-[#001F5B] focus:ring-[#001F5B]"
                />
                Cupom ativo para uso no checkout
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCouponModalOpen(false)}
                className="text-xs h-9"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSavingCoupon}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isSavingCoupon
                  ? 'Salvando...'
                  : editingCoupon
                  ? 'Salvar Alterações'
                  : 'Criar Cupom'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Modal: Create / Edit Product */}
      <Sheet open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto"
        >
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {editingProduct ? 'Editar Produto do Catálogo' : 'Criar Produto no Catálogo'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              {editingProduct
                ? 'Atualize os dados do produto no catálogo comercial.'
                : 'Cadastre uma nova oferta comercial para checkout.'}
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={(e) => void handleSaveProductSubmit(e)} className="space-y-4 pt-2">
            {productFormError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {productFormError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Nome do Produto *</label>
              <Input
                type="text"
                placeholder="Ex: Roteiro Premium Full Access"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Descrição (opcional)</label>
              <Input
                type="text"
                placeholder="Resumo exibido na oferta"
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Tipo *</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as ProductType)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-800 font-mono"
              >
                {PRODUCT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {productType === 'ITINERARY_FULL_ACCESS' && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Para <b>ITINERARY_FULL_ACCESS</b>, o checkout ignora o preço nominal abaixo e
                  cobra pela tabela fixa de duração no Core: <b>R$ 99,90</b> (≤7 dias),{' '}
                  <b>R$ 119,90</b> (8–12 dias) ou <b>R$ 139,90</b> (≥13 dias).
                </span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Preço em R$ *</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ex: 99.90"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            {editingProduct && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productActive}
                  onChange={(e) => setProductActive(e.target.checked)}
                  className="rounded border-slate-300 text-[#001F5B] focus:ring-[#001F5B]"
                />
                Produto ativo no catálogo
              </label>
            )}

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsProductModalOpen(false)}
                className="text-xs h-9"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSavingProduct}
                className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-4 font-semibold cursor-pointer"
              >
                {isSavingProduct
                  ? 'Salvando...'
                  : editingProduct
                  ? 'Salvar Alterações'
                  : 'Criar Produto'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
