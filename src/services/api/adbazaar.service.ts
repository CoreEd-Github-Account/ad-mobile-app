import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';

export interface RemoteAdBazaarOpportunity {
  id: string;
  initials: string;
  title: string;
  company: string;
  location: string;
  description: string;
  category: string;
  categoryId: string;
  posted: string;
  postedDaysAgo: number;
  budget: number;
  budgetShort: string;
  budgetFull: string;
  duration: string;
  featured: boolean;
  paidPromotion?: boolean;
  status?: string;
  createdAt: string;
}

export interface RemoteAdBazaarFreelancer {
  id: string;
  name: string;
  role: string;
  initials: string;
  location: string;
  blurb: string;
  isVerified: boolean;
}

export interface RemoteAdBazaarFeedResponse {
  featured: RemoteAdBazaarOpportunity[];
  paidPromotions?: RemoteAdBazaarOpportunity[];
  latest: RemoteAdBazaarOpportunity[];
  categories: string[];
  locations: string[];
  freelancers: RemoteAdBazaarFreelancer[];
  totals: {
    projects: number;
    featured: number;
    paidPromotions?: number;
    freelancers: number;
  };
}

/**
 * Fetches live AdBazaar projects (featured + latest), categories, locations,
 * and service providers from PostgreSQL.
 */
export async function fetchAdBazaarFeed(
  limit = 60,
  signal?: AbortSignal,
): Promise<RemoteAdBazaarFeedResponse> {
  const { data } = await apiClient.get<
    RemoteAdBazaarFeedResponse | { success?: boolean; data?: RemoteAdBazaarFeedResponse }
  >(
    `${ENDPOINTS.platform.adbazaarFeed}?limit=${encodeURIComponent(String(limit))}`,
    { signal },
  );

  return data && 'data' in data && data.data
    ? data.data
    : (data as RemoteAdBazaarFeedResponse);
}

export interface CreateAdBazaarAdPayload {
  title: string;
  description: string;
  budget: number | string;
  category?: string;
  duration?: string;
  validTill?: string;
}

/**
 * Creates a real AdBazaar ad owned by the currently logged-in user in PostgreSQL.
 */
export async function createAdBazaarAd(
  payload: CreateAdBazaarAdPayload,
): Promise<{ ad: RemoteAdBazaarOpportunity }> {
  const { data } = await apiClient.post<
    { ad: RemoteAdBazaarOpportunity } | { success?: boolean; data?: { ad: RemoteAdBazaarOpportunity } }
  >(ENDPOINTS.platform.adbazaarCreateAd, payload);

  return data && 'data' in data && data.data
    ? data.data
    : (data as { ad: RemoteAdBazaarOpportunity });
}

/**
 * Fetches all AdBazaar ads created by the currently logged-in user.
 */
export async function fetchMyAdBazaarAds(
  signal?: AbortSignal,
): Promise<{ ads: RemoteAdBazaarOpportunity[]; total: number }> {
  const { data } = await apiClient.get<
    | { ads: RemoteAdBazaarOpportunity[]; total: number }
    | { success?: boolean; data?: { ads: RemoteAdBazaarOpportunity[]; total: number } }
  >(ENDPOINTS.platform.adbazaarMyAds, { signal });

  return data && 'data' in data && data.data
    ? data.data
    : (data as { ads: RemoteAdBazaarOpportunity[]; total: number });
}

/**
 * Toggles Active / Deactive status on an ad owned by the currently logged-in user.
 */
export async function updateMyAdBazaarStatus(
  id: string,
  status: 'Active' | 'Deactive',
): Promise<{ id: string; status: 'Active' | 'Deactive' }> {
  const { data } = await apiClient.patch<
    | { id: string; status: 'Active' | 'Deactive' }
    | { success?: boolean; data?: { id: string; status: 'Active' | 'Deactive' } }
  >(`${ENDPOINTS.platform.adbazaarCreateAd}/${encodeURIComponent(id)}/status`, { status });

  return data && 'data' in data && data.data
    ? data.data
    : (data as { id: string; status: 'Active' | 'Deactive' });
}

/**
 * Submits a proposal by the logged-in user for an AdBazaar project.
 */
export async function submitAdBazaarProposal(
  adId: string,
  payload: { content: string; budget?: number | string; jobDuration?: string },
): Promise<{ id: string; adId: string; content: string; submittedBy: string; createdAt: string }> {
  const { data } = await apiClient.post<
    | { id: string; adId: string; content: string; submittedBy: string; createdAt: string }
    | {
        success?: boolean;
        data?: { id: string; adId: string; content: string; submittedBy: string; createdAt: string };
      }
  >(`${ENDPOINTS.platform.adbazaarCreateAd}/${encodeURIComponent(adId)}/proposals`, payload);

  return data && 'data' in data && data.data
    ? data.data
    : (data as { id: string; adId: string; content: string; submittedBy: string; createdAt: string });
}

export interface RemoteAdBazaarProposal {
  id: string;
  adId: string;
  adTitle: string;
  company: string;
  location: string;
  content: string;
  budget: number;
  budgetShort: string;
  duration: string;
  confirmed: boolean;
  statusLabel: 'Pending' | 'Confirmed';
  posted: string;
  createdAt: string;
}

export interface RemoteMyProposalsResponse {
  proposals: RemoteAdBazaarProposal[];
  appliedAdIds: string[];
  total: number;
}

/**
 * Fetches all proposals submitted by the currently logged-in user, along with
 * the set of ad IDs they have already applied to.
 */
export async function fetchMyAdBazaarProposals(
  signal?: AbortSignal,
): Promise<RemoteMyProposalsResponse> {
  const { data } = await apiClient.get<
    RemoteMyProposalsResponse | { success?: boolean; data?: RemoteMyProposalsResponse }
  >(ENDPOINTS.platform.adbazaarMyProposals, { signal });

  return data && 'data' in data && data.data
    ? data.data
    : (data as RemoteMyProposalsResponse);
}

export interface RemoteAdApplicantProposal {
  id: string;
  adId: string;
  adName: string;
  name: string;
  initials: string;
  role: string;
  rating: number;
  budgetPkr: string;
  status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected';
  content: string;
  timeAgo: string;
  createdAt: string;
}

/**
 * Fetches all real proposals submitted by freelancers/companies to an ad owned by the logged-in user.
 */
export async function fetchAdProposals(
  adId: string,
  signal?: AbortSignal,
): Promise<{ proposals: RemoteAdApplicantProposal[]; total: number }> {
  const { data } = await apiClient.get<
    | { proposals: RemoteAdApplicantProposal[]; total: number }
    | { success?: boolean; data?: { proposals: RemoteAdApplicantProposal[]; total: number } }
  >(`${ENDPOINTS.platform.adbazaarCreateAd}/${encodeURIComponent(adId)}/proposals`, { signal });

  return data && 'data' in data && data.data
    ? data.data
    : (data as { proposals: RemoteAdApplicantProposal[]; total: number });
}

/**
 * Updates a proposal's status (Pending | Shortlisted | Accepted | Rejected) in PostgreSQL.
 */
export async function updateAdProposalStatus(
  proposalId: string,
  status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected',
): Promise<{ id: string; status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected' }> {
  const { data } = await apiClient.patch<
    | { id: string; status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected' }
    | {
        success?: boolean;
        data?: { id: string; status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected' };
      }
  >(`/api/v1/platform/adbazaar/proposals/${encodeURIComponent(proposalId)}/status`, { status });

  return data && 'data' in data && data.data
    ? data.data
    : (data as { id: string; status: 'Pending' | 'Shortlisted' | 'Accepted' | 'Rejected' });
}
