import api from '@/lib/axios';

export interface DashboardOverview {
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

export interface DashboardFunnelStage {
  id: string;
  name: string;
  count: number;
  conversionFromPrevious: number;
  conversionFromTop: number;
  dropoff: number;
}

export interface DashboardFunnelResponse {
  period: {
    startDate: string | null;
    endDate: string | null;
  };
  stages: DashboardFunnelStage[];
}

export interface SystemHealth {
  databaseStatus: 'OK' | 'DOWN';
  uploadsFolderExists: boolean;
  openaiConfigured: boolean;
  googlePlacesConfigured: boolean;
  mediaStorageProvider: string;
  timestamp: string;
}

function toNumber(value: unknown, fallback = 0): number {
  const numeric = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN;
  return Number.isFinite(numeric) ? numeric : fallback;
}

export const getDashboardOverview = async (): Promise<DashboardOverview> => {
  const response = await api.get('/admin/dashboard/overview');
  const raw = response.data?.data || response.data || {};

  return {
    users: {
      total: toNumber(raw.users?.total),
      blocked: toNumber(raw.users?.blocked),
      newLast30Days: toNumber(raw.users?.newLast30Days),
    },
    trips: {
      total: toNumber(raw.trips?.total),
      premiumUnlocked: toNumber(raw.trips?.premiumUnlocked),
      sharedTrips: toNumber(raw.trips?.sharedTrips),
    },
    billing: {
      totalRevenue: toNumber(raw.billing?.totalRevenue),
      paidPurchases: toNumber(raw.billing?.paidPurchases),
      pendingPurchases: toNumber(raw.billing?.pendingPurchases),
    },
    ai: {
      totalRequests: toNumber(raw.ai?.totalRequests),
      successRequests: toNumber(raw.ai?.successRequests),
      failedRequests: toNumber(raw.ai?.failedRequests),
      estimatedTokensUsed: toNumber(raw.ai?.estimatedTokensUsed),
    },
  };
};

export const getDashboardFunnel = async (
  startDate?: string,
  endDate?: string,
): Promise<DashboardFunnelResponse> => {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await api.get('/admin/dashboard/funnel', { params });
  const raw = response.data?.data || response.data || {};
  const stages = Array.isArray(raw.stages)
    ? (raw.stages as DashboardFunnelStage[]).map((stage) => ({
        id: String(stage.id || ''),
        name: String(stage.name || stage.id || ''),
        count: toNumber(stage.count),
        conversionFromPrevious: toNumber(stage.conversionFromPrevious),
        conversionFromTop: toNumber(stage.conversionFromTop),
        dropoff: toNumber(stage.dropoff),
      }))
    : [];

  return {
    period: {
      startDate: raw.period?.startDate ?? startDate ?? null,
      endDate: raw.period?.endDate ?? endDate ?? null,
    },
    stages,
  };
};

export const getSystemHealth = async (): Promise<SystemHealth> => {
  const response = await api.get('/admin/dashboard/system-health');
  return response.data?.data || response.data;
};
