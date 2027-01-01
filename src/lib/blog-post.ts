import {
  asRecord,
  asSiteBlogStatus,
  asString,
  slugifySiteText,
  unwrapCoreListPayload,
  unwrapCorePayload,
} from './site-blog.ts';
import type { SiteBlogStatus } from './site-blog.ts';

export const SITE_BLOG_POST_CATEGORIES = [
  'Experiências',
  'Economia',
  'Curiosidades',
  'Destinos',
  'Dicas de Viagem',
  'Roteiros Exclusivos',
  'Gastronomia',
  'Cultura e Arte',
  'Guias de Destino',
] as const;

export interface SiteBlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  summary: string;
  content: string;
  readTime: string;
  date: string;
  displayDate: string;
  category: string;
  image: string;
  coverImage: string;
  tags: string[];
  relatedDestinations: string[];
  authorName: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  status: SiteBlogStatus;
  publishedAt: string | null;
}

export interface SiteBlogPostPayload {
  title: string;
  slug?: string;
  excerpt: string;
  summary?: string;
  content: string;
  readTime: string;
  displayDate: string;
  category: string;
  image: string;
  coverImage?: string;
  tags?: string[];
  relatedDestinations?: string[];
  authorName?: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  status?: SiteBlogStatus;
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter(Boolean);
}

export function normalizeBlogPost(raw: unknown): SiteBlogPost {
  const unwrapped = unwrapCorePayload(raw);
  const item = asRecord(unwrapped) || {};
  const excerpt = asString(item.excerpt || item.summary);
  const image = asString(item.image || item.coverImage);
  const displayDate = asString(item.displayDate || item.date);
  return {
    id: asString(item.id),
    title: asString(item.title),
    slug: asString(item.slug),
    excerpt,
    summary: asString(item.summary || excerpt),
    content: asString(item.content),
    readTime: asString(item.readTime),
    date: displayDate,
    displayDate,
    category: asString(item.category, 'Destinos'),
    image,
    coverImage: asString(item.coverImage || image),
    tags: stringList(item.tags),
    relatedDestinations: stringList(item.relatedDestinations),
    authorName: asString(item.authorName, 'Equipe 2GO'),
    seoTitle: asString(item.seoTitle),
    seoDescription: asString(item.seoDescription),
    canonicalUrl: asString(item.canonicalUrl),
    status: asSiteBlogStatus(item.status, 'DRAFT'),
    publishedAt: item.publishedAt ? asString(item.publishedAt) : null,
  };
}

export function normalizeBlogPostList(raw: unknown): {
  data: SiteBlogPost[];
  meta: { total: number; page: number; limit: number; totalPages: number };
} {
  const unwrapped = unwrapCoreListPayload(raw);
  if (Array.isArray(unwrapped)) {
    const data = unwrapped.map(normalizeBlogPost);
    return { data, meta: { total: data.length, page: 1, limit: data.length || 10, totalPages: 1 } };
  }
  const obj = asRecord(unwrapped) || {};
  const list = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.items) ? obj.items : [];
  const data = list.map(normalizeBlogPost);
  const meta = asRecord(obj.meta) || {};
  return {
    data,
    meta: {
      total: typeof meta.total === 'number' ? meta.total : data.length,
      page: typeof meta.page === 'number' ? meta.page : 1,
      limit: typeof meta.limit === 'number' ? meta.limit : 10,
      totalPages: typeof meta.totalPages === 'number' ? meta.totalPages : 1,
    },
  };
}

export function toBlogPostWritePayload(form: SiteBlogPostPayload) {
  const excerpt = form.excerpt.trim();
  const image = form.image.trim();
  const displayDate = form.displayDate.trim();
  return {
    title: form.title.trim(),
    slug: form.slug?.trim() || slugifySiteText(form.title),
    excerpt,
    summary: excerpt,
    content: form.content.trim(),
    readTime: form.readTime.trim(),
    displayDate,
    category: form.category.trim(),
    image,
    coverImage: image,
    tags: form.tags || [],
    relatedDestinations: form.relatedDestinations || [],
    authorName: form.authorName?.trim() || 'Equipe 2GO',
    seoTitle: form.seoTitle?.trim() || undefined,
    seoDescription: form.seoDescription?.trim() || undefined,
    canonicalUrl: form.canonicalUrl?.trim() || undefined,
    status: form.status || 'DRAFT',
  };
}

export function validateBlogPost(form: SiteBlogPostPayload): string[] {
  const errors: string[] = [];
  if (!form.title.trim()) errors.push('Informe o título do artigo.');
  if (!form.excerpt.trim()) errors.push('Informe o resumo que o site mostra abaixo do título.');
  if (!form.content.trim()) errors.push('Informe o conteúdo do artigo.');
  if (!form.readTime.trim()) errors.push('Informe o tempo de leitura, no formato do site, por exemplo 4 min.');
  if (!form.displayDate.trim()) errors.push('Informe a data exibida no site, por exemplo 15 Junho 2026.');
  if (!form.image.trim()) errors.push('Informe a imagem do artigo.');
  if (!form.category.trim()) errors.push('Informe a categoria do artigo.');
  return errors;
}
