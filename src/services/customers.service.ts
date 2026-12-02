import api from '@/lib/axios';

export interface CustomerSummary {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  origin: string;
  stage: 'CUSTOMER_PAID' | 'CUSTOMER_UNPAID';
  marketingConsent: boolean;
  marketingConsentAt: string | null;
  unsubscribedAt: string | null;
  createdAt: string;
  lastActiveAt: string | null;
  tripsCount: number;
  purchasesCount: number;
  totalSpent: number;
}

export interface CustomerListResponse {
  data: CustomerSummary[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CustomerFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  stage?: string;
  marketingConsent?: boolean;
  hasPurchases?: boolean;
  hasTrips?: boolean;
  origin?: string;
  startDate?: string;
  endDate?: string;
}

export interface TimelineEvent {
  type: string;
  title: string;
  description: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export type GuestJourneyStatus =
  | 'COLLECTING'
  | 'READY_TO_GENERATE'
  | 'GENERATING'
  | 'PREVIEW_READY'
  | 'AUTH_REQUIRED'
  | 'CLAIMED'
  | 'CHECKOUT_PENDING'
  | 'PAID'
  | 'EXPIRED'
  | 'FAILED';

export interface JourneyDestinationEntry {
  name?: string;
  city?: string;
  country?: string;
  destination?: string;
  arrivalDate?: string;
  departureDate?: string;
}

export function formatJourneyDestinations(destinations: unknown): string {
  if (!destinations) return '';
  if (typeof destinations === 'string') return destinations.trim();
  if (Array.isArray(destinations)) {
    const labels = destinations
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const entry = item as JourneyDestinationEntry;
          return (entry.name || entry.city || entry.destination || '').trim();
        }
        return '';
      })
      .filter(Boolean);
    return labels.join(' → ');
  }
  if (typeof destinations === 'object') {
    const entry = destinations as JourneyDestinationEntry;
    return (entry.name || entry.city || entry.destination || '').trim();
  }
  return '';
}

export interface CustomerTravelProfile {
  id: string;
  userId: string;
  bio?: string | null;
  preferredStyles?: string[];
  budgetLevel?: string | null;
  favoriteCountries?: string[];
  favoriteCities?: string[];
  preferredLanguages?: string[];
  foodPreferences?: string[];
  accessibilityNeeds?: string[];
  travelInterests?: string[];
  travelCompanions?: string[];
  avoidedDestinations?: string[];
  preferredClimate?: string[];
  bucketListDestinations?: string[];
  prefersNightlife?: boolean;
  prefersNature?: boolean;
  prefersGastronomy?: boolean;
  prefersMuseums?: boolean;
  prefersShopping?: boolean;
  prefersRelaxing?: boolean;
  averageTripDuration?: number | null;
  passportCountry?: string | null;
  instagramHandle?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer360Data {
  customer: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    role: string;
    photoUrl?: string | null;
    origin: string | null;
    marketingConsent: boolean;
    marketingConsentAt: string | null;
    unsubscribedAt: string | null;
    emailConfirmed?: boolean;
    blockedAt?: string | null;
    createdAt: string;
    updatedAt?: string;
    lastActiveAt: string | null;
    travelProfile?: CustomerTravelProfile | null;
  };
  travelProfile?: CustomerTravelProfile | null;
  metrics: {
    stage: 'CUSTOMER_PAID' | 'CUSTOMER_UNPAID';
    totalSpent: number;
    purchasesCount: number;
    tripsCount: number;
    guestJourneysCount: number;
    campaignsReceivedCount?: number;
    totalAIRequests?: number;
  };
  timeline: TimelineEvent[];
  trips: Array<{
    id: string;
    title: string;
    destination: string;
    coverImage?: string | null;
    startDate: string | null;
    endDate: string | null;
    status: string;
    dayCount?: number;
    daysCount?: number;
    itemCount?: number;
    premiumUnlocked?: boolean;
    premiumUnlockedAt?: string | null;
    createdAt: string;
  }>;
  purchases: Array<{
    id: string;
    productName?: string | null;
    productType: string | null;
    amount?: number;
    discountAmount?: number;
    finalAmount: number;
    currency?: string;
    status: string;
    provider?: string | null;
    paymentMethod: string | null;
    providerPaymentId?: string | null;
    couponCode?: string | null;
    createdAt: string;
    paidAt: string | null;
  }>;
  guestJourneys: Array<{
    id: string;
    status: GuestJourneyStatus | string;
    currentStep?: number;
    destinations?: unknown;
    destination?: string | null;
    origin?: string | null;
    travelStyle?: string | null;
    budgetLevel?: string | null;
    createdAt: string;
  }>;
  campaignsReceived: Array<{
    id: string;
    campaignId: string;
    campaignTitle?: string;
    campaign?: {
      id: string;
      name: string;
      subject: string;
    };
    status: string;
    sentAt: string | null;
    deliveredAt?: string | null;
    openedAt?: string | null;
    clickedAt?: string | null;
    createdAt?: string;
  }>;
}

export interface LeadItem {
  id: string;
  status: GuestJourneyStatus | string;
  currentStep?: number;
  destinations?: unknown;
  destination?: string | null;
  travelers?: { adults?: number; children?: number; elders?: number } | null;
  travelStyle?: string | null;
  budgetLevel?: string | null;
  hasGeneratedItinerary?: boolean;
  claimedUser?: { id: string; fullName: string; email: string } | null;
  generationErrorCode?: string | null;
  email?: string | null;
  origin?: string | null;
  createdAt: string;
  lastActiveAt?: string | null;
  expiresAt?: string | null;
}

export interface LeadsListResponse {
  data: LeadItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function listCustomers(params: CustomerFilterParams = {}): Promise<CustomerListResponse> {
  const response = await api.get('/admin/customers', { params: { ...params, hasConsent: params.marketingConsent, marketingConsent: undefined } });
  return response.data?.data || response.data;
}

export async function getCustomer360(id: string): Promise<Customer360Data> {
  const response = await api.get(`/admin/customers/${id}`);
  return response.data?.data || response.data;
}

export async function updateCustomerConsent(id: string, marketingConsent: boolean) {
  const response = await api.patch(`/admin/customers/${id}/consent`, { consent: marketingConsent });
  return response.data?.data || response.data;
}

export async function listLeads(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: GuestJourneyStatus | string;
  destination?: string;
} = {}): Promise<LeadsListResponse> {
  const response = await api.get('/admin/leads', { params });
  return response.data?.data || response.data;
}

export async function getLeadDetails(id: string) {
  const response = await api.get(`/admin/leads/${id}`);
  return response.data?.data || response.data;
}
