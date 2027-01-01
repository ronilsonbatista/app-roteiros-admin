import api from '@/lib/axios';
import {
  normalizeBlogPost,
  normalizeBlogPostList,
  SiteBlogPost,
  SiteBlogPostPayload,
  toBlogPostWritePayload,
} from '@/lib/blog-post';

export type BlogPost = SiteBlogPost;
export type { SiteBlogPostPayload };

export interface BlogListResponse {
  data: BlogPost[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function listBlogPosts(params: {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  search?: string;
} = {}): Promise<BlogListResponse> {
  const res = await api.get('/admin/blog/posts', { params });
  return normalizeBlogPostList(res.data);
}

export async function getBlogPost(id: string): Promise<BlogPost> {
  const res = await api.get(`/admin/blog/posts/${id}`);
  return normalizeBlogPost(res.data);
}

export async function createBlogPost(data: SiteBlogPostPayload): Promise<BlogPost> {
  const res = await api.post('/admin/blog/posts', toBlogPostWritePayload(data));
  return normalizeBlogPost(res.data);
}

export async function updateBlogPost(id: string, data: SiteBlogPostPayload): Promise<BlogPost> {
  const res = await api.patch(`/admin/blog/posts/${id}`, toBlogPostWritePayload(data));
  return normalizeBlogPost(res.data);
}

export async function publishBlogPost(id: string): Promise<BlogPost> {
  const res = await api.patch(`/admin/blog/posts/${id}/publish`);
  return normalizeBlogPost(res.data);
}

export async function deleteBlogPost(id: string): Promise<void> {
  await api.delete(`/admin/blog/posts/${id}`);
}
