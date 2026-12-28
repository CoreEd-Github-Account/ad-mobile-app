import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';

export interface RemoteAdBooksCompany {
  id: string;
  name: string;
  city: string;
  country: string;
  profileType: string;
  summary: string;
  aboutParagraphs: string[];
  email: string;
  phone: string;
  address: string;
  image: string;
  monogram: string;
  isVerified: boolean;
  createdAt: string;
}

export interface RemoteAdBooksProfessional {
  id: string;
  name: string;
  shortRole: string;
  fullRole: string;
  directoryTags: string[];
  directoryBlurb: string;
  careerHistory: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  image: string;
  monogram: string;
  isVerified: boolean;
  createdAt: string;
}

export interface RemoteAdBooksDirectoryResponse {
  companies: RemoteAdBooksCompany[];
  professionals: RemoteAdBooksProfessional[];
  totals: {
    companies: number;
    professionals: number;
  };
}

/**
 * Fetches live Companies and Professionals (Individuals) for AdBooks from Postgres.
 */
export async function fetchAdBooksDirectory(
  limit = 50,
  signal?: AbortSignal,
): Promise<RemoteAdBooksDirectoryResponse> {
  const { data } = await apiClient.get<
    RemoteAdBooksDirectoryResponse | { success?: boolean; data?: RemoteAdBooksDirectoryResponse }
  >(
    `${ENDPOINTS.platform.adbooksDirectory}?limit=${encodeURIComponent(String(limit))}`,
    { signal },
  );

  return data && 'data' in data && data.data
    ? data.data
    : (data as RemoteAdBooksDirectoryResponse);
}
