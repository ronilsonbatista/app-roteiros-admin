import api from '@/lib/axios';

export interface OverviewStats {
  users: {
    total: number;
    blocked: number;
    newLast30Days: number;
  };
  trips: {
    total: number;
    premiumUnlocked: number;
    sharedTrips: number;
  };
  billing: {
    totalRevenue: number;
    paidPurchases: number;
    pendingPurchases: number;
  };
  ai: {
    totalRequests: number;
    successRequests: number;
    failedRequests: number;
    estimatedTokensUsed: number;
  };
}

export interface RevenueStats {
  totalRevenue: number;
  revenueByProductType: Record<string, number>;
  purchasesByStatus: Array<{ status: string; count: number }>;
}

export interface AiUsageStats {
  requestsByProvider: Array<{ provider: string; _count: number; count?: number }>;
  requestsByModel: Array<{ model: string; _count: number; count?: number }>;
  totalTokensUsed: number;
  topUsers: Array<{ userId: string; _count: number; count?: number }>;
  recentFailures: Array<{ id: string; provider: string; errorMessage: string; createdAt: string }>;
}

export interface TopDestinations {
  tripsDestinations: Array<{ destination: string; _count: number; count?: number }>;
  baseTripsDestinations: Array<{ destination: string; _count: number; count?: number }>;
}

export interface SystemHealth {
  databaseStatus: 'OK' | 'DOWN';
  uploadsFolderExists: boolean;
  openaiConfigured: boolean;
  googlePlacesConfigured: boolean;
  mediaStorageProvider: string;
  timestamp: string;
}

export interface StorageStats {
  totalFiles: number;
  totalSize: number;
  breakdown: Record<string, { files: number; size: number }>;
}

/**
 * Fetch platform overview KPIs
 */
export async function getOverview(): Promise<OverviewStats> {
  const response = await api.get('/admin/dashboard/overview');
  return response.data?.data || response.data;
}

/**
 * Fetch revenue statistics with optional date boundaries
 */
export async function getRevenue(startDate?: string, endDate?: string): Promise<RevenueStats> {
  const params: Record<string, any> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await api.get('/admin/dashboard/revenue', { params });
  return response.data?.data || response.data;
}

/**
 * Fetch AI generation and token usage statistics
 */
export async function getAiUsage(): Promise<AiUsageStats> {
  const response = await api.get('/admin/dashboard/ai-usage');
  return response.data?.data || response.data;
}

/**
 * Fetch most popular trip and base trip destinations
 */
export async function getTopDestinations(): Promise<TopDestinations> {
  const response = await api.get('/admin/dashboard/top-destinations');
  return response.data?.data || response.data;
}

/**
 * Fetch monthly user growth dataset
 */
export async function getUsersGrowth(): Promise<Record<string, number>> {
  const response = await api.get('/admin/dashboard/users-growth');
  return response.data?.data || response.data;
}

/**
 * Fetch monthly trip creation growth dataset
 */
export async function getTripsGrowth(): Promise<Record<string, number>> {
  const response = await api.get('/admin/dashboard/trips-growth');
  return response.data?.data || response.data;
}

/**
 * Fetch storage sizing and folder breakdown details
 */
export async function getStorageStats(): Promise<StorageStats> {
  const response = await api.get('/admin/dashboard/storage');
  return response.data?.data || response.data;
}

/**
 * Fetch platform system health status
 */
export async function getSystemHealth(): Promise<SystemHealth> {
  const response = await api.get('/admin/dashboard/system-health');
  return response.data?.data || response.data;
}

export interface FunnelStage {
  id?: string;
  stage: string;
  name?: string;
  count: number;
  conversionFromPrevious: number;
  conversionFromFirst: number;
  conversionFromTop?: number;
  dropoff?: number;
}

export interface FunnelStats {
  period: { startDate?: string | null; endDate?: string | null };
  funnel: FunnelStage[];
  stages: FunnelStage[];
  summary: {
    totalVisitors: number;
    totalPaidCustomers: number;
    overallConversionRate: number;
  };
}

function normalizeFunnelResponse(raw: any): FunnelStats {
  const rawStages: any[] = Array.isArray(raw?.stages)
    ? raw.stages
    : Array.isArray(raw?.funnel)
      ? raw.funnel
      : [];

  const normalizedStages: FunnelStage[] = rawStages.map((s) => ({
    id: s.id,
    stage: s.name || s.stage || s.id || '',
    name: s.name || s.stage || s.id || '',
    count: Number(s.count || 0),
    conversionFromPrevious: Number(s.conversionFromPrevious ?? 0),
    conversionFromFirst: Number(s.conversionFromTop ?? s.conversionFromFirst ?? 0),
    conversionFromTop: Number(s.conversionFromTop ?? s.conversionFromFirst ?? 0),
    dropoff: s.dropoff !== undefined ? Number(s.dropoff) : undefined,
  }));

  const firstCount = normalizedStages[0]?.count ?? 0;
  const lastStage = normalizedStages[normalizedStages.length - 1];
  const lastCount = lastStage?.count ?? 0;
  const computedRate =
    firstCount > 0 ? Number(((lastCount / firstCount) * 100).toFixed(1)) : 0;

  const summary = raw?.summary
    ? {
        totalVisitors: Number(raw.summary.totalVisitors ?? firstCount),
        totalPaidCustomers: Number(raw.summary.totalPaidCustomers ?? lastCount),
        overallConversionRate: Number(raw.summary.overallConversionRate ?? computedRate),
      }
    : {
        totalVisitors: firstCount,
        totalPaidCustomers: lastCount,
        overallConversionRate: computedRate,
      };

  return {
    period: raw?.period || { startDate: null, endDate: null },
    funnel: normalizedStages,
    stages: normalizedStages,
    summary,
  };
}

export async function getFunnel(startDate?: string, endDate?: string): Promise<FunnelStats> {
  const params: Record<string, any> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  try {
    const response = await api.get('/admin/dashboard/funnel', { params });
    return normalizeFunnelResponse(response.data?.data || response.data);
  } catch {
    const response = await api.get('/admin/analytics/funnel', { params });
    return normalizeFunnelResponse(response.data?.data || response.data);
  }
}

