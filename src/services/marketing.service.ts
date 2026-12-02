import api from '@/lib/axios';

export interface Segment {
  id: string;
  name: string;
  description: string | null;
  criteria: Record<string, any>;
  cachedCount: number;
  _count?: { campaigns: number };
  createdAt: string;
  updatedAt: string;
}

export interface AudiencePreviewResult {
  totalMatching: number;
  eligibleCount: number;
  suppressedCount: number;
  sampleRecipients: Array<{
    id: string;
    email: string;
    fullName: string;
  }>;
}

export interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  preheader: string | null;
  content: string;
  variables: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CampaignStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PROCESSING'
  | 'SENT'
  | 'PARTIALLY_SENT'
  | 'FAILED'
  | 'CANCELLED';

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  preheader: string | null;
  content: string;
  status: CampaignStatus;
  segmentId: string | null;
  templateId: string | null;
  totalAudience: number;
  sentCount: number;
  failedCount: number;
  openCount: number;
  clickCount: number;
  scheduledAt: string | null;
  sentAt: string | null;
  segment?: { id: string; name: string } | null;
  template?: { id: string; name: string; category: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignListResponse {
  data: Campaign[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CampaignDryRunResult {
  campaign: {
    id: string;
    name: string;
    status: string;
  };
  audience: {
    totalEligible: number;
    totalSuppressedNoConsent: number;
    sampleCount: number;
    samples: Array<{ id: string; email: string; fullName: string }>;
  };
  preview: {
    renderedSubject: string;
    renderedContent: string;
  };
  canSendReal: boolean;
}

// ==========================================
// SEGMENTS API
// ==========================================

export async function listSegments(): Promise<Segment[]> {
  const res = await api.get('/admin/marketing/segments');
  const payload = res.data?.data || res.data;
  return Array.isArray(payload) ? payload : [];
}

export async function createSegment(data: {
  name: string;
  description?: string;
  criteria: Record<string, any>;
}): Promise<Segment> {
  const res = await api.post('/admin/marketing/segments', data);
  return res.data?.data || res.data;
}

export async function updateSegment(
  id: string,
  data: { name?: string; description?: string; criteria?: Record<string, any> },
): Promise<Segment> {
  const res = await api.patch(`/admin/marketing/segments/${id}`, data);
  return res.data?.data || res.data;
}

export async function deleteSegment(id: string): Promise<void> {
  await api.delete(`/admin/marketing/segments/${id}`);
}

export async function previewAudience(criteria: Record<string, any>): Promise<AudiencePreviewResult> {
  const res = await api.post('/admin/marketing/segments/preview-query', criteria);
  return res.data?.data || res.data;
}

// ==========================================
// TEMPLATES API
// ==========================================

export async function listTemplates(category?: string): Promise<EmailTemplate[]> {
  const res = await api.get('/admin/marketing/templates');
  const payload = res.data?.data || res.data;
  const templates: EmailTemplate[] = Array.isArray(payload) ? payload : [];
  if (category) {
    return templates.filter((t) => t.category === category);
  }
  return templates;
}

export async function getTemplate(id: string): Promise<EmailTemplate> {
  const res = await api.get(`/admin/marketing/templates/${id}`);
  return res.data?.data || res.data;
}

export async function createTemplate(data: {
  name: string;
  category: string;
  subject: string;
  preheader?: string;
  content: string;
  variables?: string[];
  active?: boolean;
}): Promise<EmailTemplate> {
  const res = await api.post('/admin/marketing/templates', data);
  return res.data?.data || res.data;
}

export async function updateTemplate(
  id: string,
  data: {
    name?: string;
    category?: string;
    subject?: string;
    preheader?: string;
    content?: string;
    variables?: string[];
    active?: boolean;
  },
): Promise<EmailTemplate> {
  const res = await api.patch(`/admin/marketing/templates/${id}`, data);
  return res.data?.data || res.data;
}

export async function deleteTemplate(id: string): Promise<void> {
  await api.delete(`/admin/marketing/templates/${id}`);
}

// ==========================================
// CAMPAIGNS API
// ==========================================

export async function listCampaigns(params: {
  page?: number;
  limit?: number;
} = {}): Promise<CampaignListResponse> {
  const res = await api.get('/admin/marketing/campaigns', { params });
  const payload = res.data?.data || res.data;
  if (Array.isArray(payload)) {
    return {
      data: payload,
      meta: { total: payload.length, page: 1, limit: payload.length || 10, totalPages: 1 },
    };
  }
  return {
    data: Array.isArray(payload?.data) ? payload.data : [],
    meta: payload?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 },
  };
}

export async function getCampaign(id: string): Promise<Campaign> {
  const res = await api.get(`/admin/marketing/campaigns/${id}`);
  return res.data?.data || res.data;
}

export async function createCampaign(data: {
  name: string;
  subject: string;
  preheader?: string;
  content: string;
  segmentId?: string;
  templateId?: string;
  scheduledAt?: string;
}): Promise<Campaign> {
  const res = await api.post('/admin/marketing/campaigns', data);
  return res.data?.data || res.data;
}

export async function updateCampaign(
  id: string,
  data: {
    name?: string;
    subject?: string;
    preheader?: string;
    content?: string;
    segmentId?: string;
    templateId?: string;
    scheduledAt?: string;
  },
): Promise<Campaign> {
  const res = await api.patch(`/admin/marketing/campaigns/${id}`, data);
  return res.data?.data || res.data;
}

export async function deleteCampaign(id: string): Promise<void> {
  await api.delete(`/admin/marketing/campaigns/${id}`);
}

export async function dryRunCampaign(id: string): Promise<CampaignDryRunResult> {
  const res = await api.post(`/admin/marketing/campaigns/${id}/dry-run`);
  return res.data?.data || res.data;
}

export async function sendTestEmail(id: string, email: string) {
  const res = await api.post(`/admin/marketing/campaigns/${id}/send-test`, { email });
  return res.data?.data || res.data;
}

export async function scheduleOrSendCampaign(id: string, scheduledAt?: string) {
  const res = await api.post(
    `/admin/marketing/campaigns/${id}/schedule`,
    scheduledAt ? { scheduledAt } : undefined,
  );
  return res.data?.data || res.data;
}

export async function cancelCampaign(id: string) {
  const res = await api.post(`/admin/marketing/campaigns/${id}/cancel`);
  return res.data?.data || res.data;
}
