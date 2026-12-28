import AsyncStorage from '@react-native-async-storage/async-storage';
import { updateAccountProfile } from '@/store/account';
import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';

const AUTH_TOKEN_KEY = 'auth_token';
const AUTH_USER_KEY = 'auth_user';
const LAST_LOGIN_EMAIL_KEY = 'last_login_email';

/** Returns the last successfully logged-in / signed-up email (persists across logout). */
export async function getLastLoginEmail(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(LAST_LOGIN_EMAIL_KEY)) ?? '';
  } catch {
    return '';
  }
}

function syncUserToAccountStore(user?: PlatformUserSummary | null) {
  if (!user) return;
  const displayName = (user.companyName || user.name || user.email || '').trim();
  const visibility = (user.visibility || '').toLowerCase().startsWith('private')
    ? 'connections'
    : 'public';
  updateAccountProfile({
    ...(displayName ? { name: displayName } : {}),
    ...(user.country ? { country: user.country, city: user.country } : {}),
    ...(user.profileType ? { category: user.profileType } : {}),
    profileVisibility: visibility,
  });
}

export interface PlatformUserSummary {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: string;
  accountType: 'individual' | 'company';
  profileType: string;
  companyName: string;
  country: string;
  visibility: string;
  interests: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSignupResponse {
  token: string;
  user: PlatformUserSummary;
}

export interface UpdatePlatformProfilePayload {
  accountType?: string | null;
  fullName?: string;
  companyName?: string;
  phone?: string;
  subProfileType?: string | null;
  country?: string | null;
  visibility?: string | null;
  interests?: string[];
  dob?: string;
}

/**
 * Creates a platform user account (email + password) and stores the bearer token
 * in AsyncStorage so subsequent profile setup steps can update the account.
 */
export async function signupPlatformAccount(
  email: string,
  password: string,
): Promise<PlatformSignupResponse> {
  const { data } = await apiClient.post<
    PlatformSignupResponse | { success?: boolean; data?: PlatformSignupResponse }
  >(
    ENDPOINTS.platform.signup,
    { email: email.trim().toLowerCase(), password },
  );

  const unwrapped =
    data && 'data' in data && data.data ? data.data : (data as PlatformSignupResponse);

  if (unwrapped?.token) {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, unwrapped.token);
  }
  if (unwrapped?.user) {
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(unwrapped.user));
    if (unwrapped.user.email) {
      await AsyncStorage.setItem(LAST_LOGIN_EMAIL_KEY, unwrapped.user.email.trim().toLowerCase());
    }
    syncUserToAccountStore(unwrapped.user);
  }
  return unwrapped;
}

/**
 * Authenticates an existing platform user (email + password) and stores the
 * bearer token + user summary in AsyncStorage.
 */
export async function loginPlatformAccount(
  email: string,
  password: string,
): Promise<PlatformSignupResponse> {
  const { data } = await apiClient.post<
    PlatformSignupResponse | { success?: boolean; data?: PlatformSignupResponse }
  >(
    ENDPOINTS.platform.login,
    { email: email.trim().toLowerCase(), password },
  );

  const unwrapped =
    data && 'data' in data && data.data ? data.data : (data as PlatformSignupResponse);

  if (unwrapped?.token) {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, unwrapped.token);
  }
  if (unwrapped?.user) {
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(unwrapped.user));
    if (unwrapped.user.email) {
      await AsyncStorage.setItem(LAST_LOGIN_EMAIL_KEY, unwrapped.user.email.trim().toLowerCase());
    }
    syncUserToAccountStore(unwrapped.user);
  }
  return unwrapped;
}

/**
 * Updates the currently signed-up platform user's profile fields in Postgres.
 */
export async function updatePlatformProfile(
  payload: UpdatePlatformProfilePayload,
): Promise<{ user: PlatformUserSummary }> {
  const { data } = await apiClient.patch<
    { user: PlatformUserSummary } | { success?: boolean; data?: { user: PlatformUserSummary } }
  >(
    ENDPOINTS.platform.profile,
    payload,
  );

  const unwrapped =
    data && 'data' in data && data.data
      ? data.data
      : (data as { user: PlatformUserSummary });
  if (unwrapped?.user) {
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(unwrapped.user));
    syncUserToAccountStore(unwrapped.user);
  }
  return unwrapped;
}
