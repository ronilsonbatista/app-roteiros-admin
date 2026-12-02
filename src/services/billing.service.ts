import api from '@/lib/axios';

export type ProductType =
  | 'ITINERARY_FULL_ACCESS'
  | 'AI_CREDITS'
  | 'PREMIUM_TEMPLATE';

export type PurchaseStatus =
  | 'PENDING'
  | 'PAID'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'CHARGEBACK';

export type DiscountType = 'PERCENTAGE' | 'FIXED';

export type TripPricingTier = 'UP_TO_7' | 'FROM_8_TO_12' | 'FROM_13';

export interface DurationPricingTierInfo {
  tier: TripPricingTier;
  label: string;
  rangeLabel: string;
  minDays: number;
  maxDays: number | null;
  amount: number;
  currency: 'BRL';
}

/**
 * Canonical duration-based itinerary list prices (read-only mirror of Core `src/billing/trip-pricing.ts`).
 */
export const ITINERARY_DURATION_PRICING_TIERS: readonly DurationPricingTierInfo[] = [
  {
    tier: 'UP_TO_7',
    label: 'Até 7 dias',
    rangeLabel: '1 a 7 dias',
    minDays: 1,
    maxDays: 7,
    amount: 99.9,
    currency: 'BRL',
  },
  {
    tier: 'FROM_8_TO_12',
    label: '8 a 12 dias',
    rangeLabel: '8 a 12 dias',
    minDays: 8,
    maxDays: 12,
    amount: 119.9,
    currency: 'BRL',
  },
  {
    tier: 'FROM_13',
    label: '13 ou mais dias',
    rangeLabel: '13+ dias',
    minDays: 13,
    maxDays: null,
    amount: 139.9,
    currency: 'BRL',
  },
] as const;

export function resolveDurationPricingTier(days: number): DurationPricingTierInfo {
  const normalized = Math.max(1, Math.floor(days));
  if (normalized <= 7) return ITINERARY_DURATION_PRICING_TIERS[0];
  if (normalized <= 12) return ITINERARY_DURATION_PRICING_TIERS[1];
  return ITINERARY_DURATION_PRICING_TIERS[2];
}

export interface Product {
  id: string;
  name: string;
  description?: string | null;
  type: ProductType;
  price: number;
  currency: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseProduct {
  id: string;
  name: string;
  type: ProductType | string;
}

export interface PurchaseCoupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
}

export interface PurchaseTrip {
  id: string;
  title: string;
  destination?: string;
  startDate?: string | null;
  endDate?: string | null;
  premiumUnlockedAt?: string | null;
}

export interface PurchaseUser {
  id: string;
  email: string;
  fullName: string;
}

export interface Purchase {
  id: string;
  userId: string;
  productId: string;
  couponId: string | null;
  tripId: string | null;
  status: PurchaseStatus;
  amount: number;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  currency: string;
  provider?: string | null;
  providerPaymentId?: string | null;
  paymentMethod?: string | null;
  mockPaymentId: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  refundedAt: string | null;
  chargebackAt?: string | null;
  createdAt: string;
  updatedAt: string;
  user: PurchaseUser;
  product: PurchaseProduct;
  coupon?: PurchaseCoupon | null;
  trip: PurchaseTrip | null;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  active: boolean;
  productType?: ProductType | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PurchaseListResponse {
  data: Purchase[];
  meta: PurchaseListMeta;
}

export interface BillingKPIs {
  totalPurchases: number;
  paidPurchases: number;
  pendingPurchases: number;
  totalRevenue: number;
  monthRevenue: number;
}

export interface PurchaseListFilters {
  page?: number;
  limit?: number;
  status?: PurchaseStatus;
  userId?: string;
  productId?: string;
  tripId?: string;
}

function toNumber(value: unknown, fallback = 0): number {
  const numeric = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeProduct(raw: Product): Product {
  return {
    ...raw,
    price: toNumber(raw.price),
  };
}

function normalizeCoupon(raw: Coupon): Coupon {
  return {
    ...raw,
    discountValue: toNumber(raw.discountValue),
  };
}

function normalizePurchase(raw: Purchase): Purchase {
  const amount = toNumber(raw.amount);
  const originalAmount = raw.originalAmount !== undefined && raw.originalAmount !== null
    ? toNumber(raw.originalAmount, amount)
    : amount;
  const discountAmount = toNumber(raw.discountAmount, 0);
  const finalAmount = raw.finalAmount !== undefined && raw.finalAmount !== null
    ? toNumber(raw.finalAmount, amount)
    : amount;

  return {
    ...raw,
    amount,
    originalAmount,
    discountAmount,
    finalAmount,
    coupon: raw.coupon
      ? {
          ...raw.coupon,
          discountValue: toNumber(raw.coupon.discountValue),
        }
      : null,
  };
}

export async function listPurchases(
  filters: PurchaseListFilters,
): Promise<PurchaseListResponse> {
  const response = await api.get('/admin/purchases', { params: filters });
  const payload = response.data?.data || response.data;
  const items = Array.isArray(payload?.data)
    ? (payload.data as Purchase[]).map(normalizePurchase)
    : [];
  const meta: PurchaseListMeta = payload?.meta || {
    total: items.length,
    page: filters.page || 1,
    limit: filters.limit || 10,
    totalPages: 0,
  };

  return { data: items, meta };
}

export async function getPurchaseDetails(id: string): Promise<Purchase> {
  const response = await api.get(`/admin/purchases/${id}`);
  const payload = response.data?.data || response.data;
  return normalizePurchase(payload as Purchase);
}

export async function listProducts(): Promise<Product[]> {
  const response = await api.get('/admin/products');
  const payload = response.data?.data || response.data;
  return Array.isArray(payload) ? (payload as Product[]).map(normalizeProduct) : [];
}

export async function createProduct(data: {
  name: string;
  description?: string;
  type: ProductType;
  price: number;
  currency?: string;
}): Promise<Product> {
  const response = await api.post('/admin/products', data);
  return normalizeProduct((response.data?.data || response.data) as Product);
}

export async function updateProduct(
  id: string,
  data: {
    name?: string;
    description?: string;
    type?: ProductType;
    price?: number;
    currency?: string;
    active?: boolean;
  },
): Promise<Product> {
  const response = await api.patch(`/admin/products/${id}`, data);
  return normalizeProduct((response.data?.data || response.data) as Product);
}

export async function deactivateProduct(id: string): Promise<Product> {
  const response = await api.patch(`/admin/products/${id}/deactivate`);
  return normalizeProduct((response.data?.data || response.data) as Product);
}

export async function listCoupons(): Promise<Coupon[]> {
  const response = await api.get('/admin/coupons');
  const payload = response.data?.data || response.data;
  return Array.isArray(payload) ? (payload as Coupon[]).map(normalizeCoupon) : [];
}

export async function createCoupon(data: {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  productType?: ProductType;
  startsAt?: string;
  expiresAt?: string;
  active?: boolean;
}): Promise<Coupon> {
  const response = await api.post('/admin/coupons', data);
  return normalizeCoupon((response.data?.data || response.data) as Coupon);
}

export async function updateCoupon(
  id: string,
  data: {
    code?: string;
    discountType?: DiscountType;
    discountValue?: number;
    productType?: ProductType;
    startsAt?: string | null;
    expiresAt?: string | null;
    active?: boolean;
  },
): Promise<Coupon> {
  const response = await api.patch(`/admin/coupons/${id}`, data);
  return normalizeCoupon((response.data?.data || response.data) as Coupon);
}

export async function deactivateCoupon(id: string): Promise<Coupon> {
  const response = await api.patch(`/admin/coupons/${id}/deactivate`);
  return normalizeCoupon((response.data?.data || response.data) as Coupon);
}

export async function getBillingKPIs(): Promise<BillingKPIs> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [overviewResponse, revenueResponse] = await Promise.all([
    api.get('/admin/dashboard/overview'),
    api.get('/admin/dashboard/revenue', { params: { startDate: startOfMonth } }),
  ]);

  const overview = overviewResponse.data?.data || overviewResponse.data || {};
  const revenue = revenueResponse.data?.data || revenueResponse.data || {};

  const paid = toNumber(overview.billing?.paidPurchases);
  const pending = toNumber(overview.billing?.pendingPurchases);

  return {
    totalPurchases: paid + pending,
    paidPurchases: paid,
    pendingPurchases: pending,
    totalRevenue: toNumber(overview.billing?.totalRevenue),
    monthRevenue: toNumber(revenue.totalRevenue),
  };
}
