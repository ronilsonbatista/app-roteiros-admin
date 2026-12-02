import api from '@/lib/axios';

export type ContentStatus = 'DRAFT' | 'REVIEW' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export interface AIGuideline {
  id: string;
  key: string;
  name: string;
  description: string | null;
  content: string;
  active: boolean;
  updatedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  slug: string;
  category: string;
  destination: string | null;
  summary: string | null;
  content: string;
  status: ContentStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export interface EditorialAssistResult {
  action: string;
  output: string;
  model: string;
  tokensUsed: number;
  provider: string;
}

export interface PlaygroundSimulateResult {
  success: boolean;
  simulationData: {
    destination: string;
    numberOfDays: number;
    travelStyle: string;
    budgetLevel: string;
    days: Array<{
      dayNumber: number;
      title: string;
      description: string;
      items: Array<{
        period: string;
        title: string;
        category: string;
        description: string;
      }>;
    }>;
  };
  metrics: {
    model: string;
    tokensUsed: number;
    durationMs: number;
    isRealProvider: boolean;
  };
  timestamp: string;
}

// ==========================================
// GUIDELINES
// ==========================================

export async function listGuidelines(): Promise<AIGuideline[]> {
  const res = await api.get('/admin/ai-intelligence/guidelines');
  return res.data?.data || res.data;
}

export async function updateGuideline(
  key: string,
  data: { content: string; active?: boolean },
): Promise<AIGuideline> {
  const res = await api.patch(`/admin/ai-intelligence/guidelines/${encodeURIComponent(key)}`, data);
  return res.data?.data || res.data;
}

// ==========================================
// KNOWLEDGE BASE
// ==========================================

export async function listKnowledgeArticles(params: {
  category?: string;
  destination?: string;
} = {}): Promise<KnowledgeArticle[]> {
  const res = await api.get('/admin/ai-intelligence/knowledge', { params });
  return res.data?.data || res.data;
}

export async function getKnowledgeArticle(id: string): Promise<KnowledgeArticle> {
  const res = await api.get(`/admin/ai-intelligence/knowledge/${id}`);
  return res.data?.data || res.data;
}

export async function createKnowledgeArticle(data: {
  title: string;
  slug?: string;
  category: string;
  destination?: string;
  summary?: string;
  content: string;
  status?: ContentStatus;
}): Promise<KnowledgeArticle> {
  const res = await api.post('/admin/ai-intelligence/knowledge', data);
  return res.data?.data || res.data;
}

export async function updateKnowledgeArticle(
  id: string,
  data: {
    title?: string;
    slug?: string;
    category?: string;
    destination?: string;
    summary?: string;
    content?: string;
    status?: ContentStatus;
  },
): Promise<KnowledgeArticle> {
  const res = await api.patch(`/admin/ai-intelligence/knowledge/${id}`, data);
  return res.data?.data || res.data;
}

export async function deleteKnowledgeArticle(id: string): Promise<void> {
  await api.delete(`/admin/ai-intelligence/knowledge/${id}`);
}

// ==========================================
// EDITORIAL ASSIST & PLAYGROUND
// ==========================================

export async function requestEditorialAssist(data: {
  action: 'GENERATE_DRAFT' | 'SUGGEST_TITLES' | 'SEO_META' | 'SUMMARIZE' | 'IMPROVE_TEXT';
  topic?: string;
  destination?: string;
  targetAudience?: string;
  existingContent?: string;
  context?: string;
}): Promise<EditorialAssistResult> {
  const res = await api.post('/admin/ai-intelligence/editorial-assist', data);
  return res.data?.data || res.data;
}

export async function runPlaygroundSimulation(data: {
  destination: string;
  numberOfDays: number;
  travelStyle?: string;
  budgetLevel?: string;
  interests?: string[];
  additionalPrompt?: string;
}): Promise<PlaygroundSimulateResult> {
  const res = await api.post('/admin/ai-intelligence/playground', data, { timeout: 180000 });
  return res.data?.data || res.data;
}
