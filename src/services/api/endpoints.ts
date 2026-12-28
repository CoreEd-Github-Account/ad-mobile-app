export type CategoryModuleType =
  | 'adbazaar'
  | 'adbooks'
  | 'adleaks'
  | 'admeet'
  | 'adguru'
  | 'adread'
  | 'adpro';

export const ENDPOINTS = {
  admin: {
    categories: (type: CategoryModuleType | string) =>
      `/api/v1/admin/categories?type=${encodeURIComponent(type)}`,
  },
  adPro: {
    apply: '/api/v1/adpro/apply',
  },
  platform: {
    signup: '/api/v1/platform/auth/signup',
    login: '/api/v1/platform/auth/login',
    profile: '/api/v1/platform/profile',
    adbooksDirectory: '/api/v1/platform/adbooks/directory',
    adbazaarFeed: '/api/v1/platform/adbazaar/feed',
    adbazaarCreateAd: '/api/v1/platform/adbazaar/ads',
    adbazaarMyAds: '/api/v1/platform/adbazaar/my-ads',
    adbazaarMyProposals: '/api/v1/platform/adbazaar/my-proposals',
    adtalentJobs: '/api/v1/platform/adtalent/jobs',
    adtalentMyJobs: '/api/v1/platform/adtalent/my-jobs',
    adtalentMyApplications: '/api/v1/platform/adtalent/my-applications',
    adleaksFeed: '/api/v1/platform/adleaks/feed',
    adleaksCreatePost: '/api/v1/platform/adleaks/posts',
    uploads: '/api/v1/platform/uploads',
  },
} as const;
