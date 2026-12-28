import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';

export interface RemoteAdLeaksCategory {
  id: string;
  label: string;
}

export interface RemoteAdLeaksArticle {
  id: string;
  title: string;
  summary: string;
  paragraphs: string[];
  categoryId: string;
  categoryName: string;
  tagLabel: string;
  tagColor: string;
  tagBg: string;
  timeAgo: string;
  author: string;
  featured: boolean;
  imageUrl?: string;
  createdAt: string;
  socialLinks?: {
    facebook?: string;
    linkedin?: string;
    twitter?: string;
  };
}

export interface RemoteAdLeaksFeedResponse {
  articles: RemoteAdLeaksArticle[];
  categories: RemoteAdLeaksCategory[];
  freshLeaks: Array<{ id: string; text: string }>;
  totals: { articles: number; categories: number };
}

export interface CreateAdLeaksPostPayload {
  title: string;
  body: string;
  categoryId?: string;
  date?: string;
  facebook?: string;
  linkedin?: string;
  twitter?: string;
  image?: string;
}

function unwrap<T>(data: T | { success?: boolean; data?: T }): T {
  return data && typeof data === 'object' && 'data' in data && data.data !== undefined
    ? (data.data as T)
    : (data as T);
}

export async function fetchAdLeaksFeed(
  limit = 80,
  signal?: AbortSignal,
): Promise<RemoteAdLeaksFeedResponse> {
  const { data } = await apiClient.get<
    RemoteAdLeaksFeedResponse | { success?: boolean; data?: RemoteAdLeaksFeedResponse }
  >(`${ENDPOINTS.platform.adleaksFeed}?limit=${encodeURIComponent(String(limit))}`, { signal });
  return unwrap(data);
}

export async function createAdLeaksPost(
  payload: CreateAdLeaksPostPayload,
): Promise<RemoteAdLeaksArticle> {
  const { data } = await apiClient.post<
    RemoteAdLeaksArticle | { success?: boolean; data?: RemoteAdLeaksArticle }
  >(ENDPOINTS.platform.adleaksCreatePost, payload);
  return unwrap(data);
}
