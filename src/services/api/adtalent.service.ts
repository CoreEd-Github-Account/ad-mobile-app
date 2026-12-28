import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import type { AdTalentJob, AdTalentJobType, AdTalentWorkMode } from '@/features/adtalent/adTalentData';

export interface RemoteAdTalentJobsResponse {
  jobs: AdTalentJob[];
  locations: string[];
  total: number;
}

export interface CreateAdTalentJobPayload {
  title: string;
  company: string;
  location?: string;
  workMode?: AdTalentWorkMode;
  type?: AdTalentJobType;
  salary?: string;
  category?: string;
  categoryId?: string;
  experience?: string;
  description: string;
}

export interface SubmitAdTalentApplicationPayload {
  fullName: string;
  phone: string;
  email: string;
  coverNote?: string;
  resumeName?: string;
}

export interface RemoteAdTalentApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  location: string;
  applicantId: string;
  fullName: string;
  phone: string;
  email: string;
  coverNote: string;
  resumeName: string;
  status: string;
  createdAt: string;
  posted: string;
}

function unwrap<T>(data: T | { success?: boolean; data?: T }): T {
  return data && typeof data === 'object' && 'data' in data && data.data !== undefined
    ? (data.data as T)
    : (data as T);
}

export async function fetchAdTalentJobs(
  limit = 100,
  signal?: AbortSignal,
): Promise<RemoteAdTalentJobsResponse> {
  const { data } = await apiClient.get<
    RemoteAdTalentJobsResponse | { success?: boolean; data?: RemoteAdTalentJobsResponse }
  >(`${ENDPOINTS.platform.adtalentJobs}?limit=${encodeURIComponent(String(limit))}`, { signal });
  return unwrap(data);
}

export async function createAdTalentJob(payload: CreateAdTalentJobPayload): Promise<AdTalentJob> {
  const { data } = await apiClient.post<
    AdTalentJob | { success?: boolean; data?: AdTalentJob }
  >(ENDPOINTS.platform.adtalentJobs, payload);
  return unwrap(data);
}

export async function fetchMyAdTalentJobs(signal?: AbortSignal): Promise<{ jobs: AdTalentJob[] }> {
  const { data } = await apiClient.get<
    { jobs: AdTalentJob[] } | { success?: boolean; data?: { jobs: AdTalentJob[] } }
  >(ENDPOINTS.platform.adtalentMyJobs, { signal });
  return unwrap(data);
}

export async function updateMyAdTalentJobStatus(
  id: string,
  status: 'Active' | 'Deactive',
): Promise<AdTalentJob> {
  const { data } = await apiClient.patch<
    AdTalentJob | { success?: boolean; data?: AdTalentJob }
  >(`${ENDPOINTS.platform.adtalentJobs}/${encodeURIComponent(id)}/status`, { status });
  return unwrap(data);
}

export async function submitAdTalentApplication(
  jobId: string,
  payload: SubmitAdTalentApplicationPayload,
): Promise<RemoteAdTalentApplication> {
  const { data } = await apiClient.post<
    RemoteAdTalentApplication | { success?: boolean; data?: RemoteAdTalentApplication }
  >(`${ENDPOINTS.platform.adtalentJobs}/${encodeURIComponent(jobId)}/apply`, payload);
  return unwrap(data);
}

export async function fetchMyAdTalentApplications(
  signal?: AbortSignal,
): Promise<{ applications: RemoteAdTalentApplication[]; appliedJobIds: string[] }> {
  const { data } = await apiClient.get<
    | { applications: RemoteAdTalentApplication[]; appliedJobIds: string[] }
    | { success?: boolean; data?: { applications: RemoteAdTalentApplication[]; appliedJobIds: string[] } }
  >(ENDPOINTS.platform.adtalentMyApplications, { signal });
  return unwrap(data);
}
