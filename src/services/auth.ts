import * as NativeSecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Expo Secure Store only works on phones. In a web browser (pressing "w" in
// the Expo terminal), the login token is kept in the browser's localStorage.
const SecureStore =
  Platform.OS === 'web'
    ? {
        getItemAsync: async (key: string) => localStorage.getItem(key),
        setItemAsync: async (key: string, value: string) => localStorage.setItem(key, value),
        deleteItemAsync: async (key: string) => localStorage.removeItem(key),
      }
    : NativeSecureStore;

import { apiRequest } from '@/services/api';

const TOKEN_KEY = 'quickswapp_token';

export type User = {
  user_id: number;
  username: string;
  email: string;
};

// ---------- Saved login token (kept safely on the phone) ----------

export function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

// ---------- Register / verify ----------

export function registerUser(username: string, email: string, password: string, confirmPassword: string) {
  return apiRequest<{ email: string }>('/auth/register.php', {
    method: 'POST',
    body: { username, email, password, confirm_password: confirmPassword },
  });
}

export function verifyEmail(email: string, code: string) {
  return apiRequest('/auth/verify-email.php', { method: 'POST', body: { email, code } });
}

export function resendCode(email: string) {
  return apiRequest<{ wait_seconds: number }>('/auth/resend-code.php', {
    method: 'POST',
    body: { email },
  });
}

// ---------- Login / logout ----------

export async function loginUser(email: string, password: string) {
  const result = await apiRequest<{
    token: string;
    user: User;
    needs_verification: boolean;
    email: string;
  }>('/auth/login.php', { method: 'POST', body: { email, password } });

  if (result.ok && result.data.token) {
    await SecureStore.setItemAsync(TOKEN_KEY, result.data.token);
  }
  return result;
}

export async function logoutUser(): Promise<void> {
  const token = await getToken();
  if (token) {
    await apiRequest('/auth/logout.php', { method: 'POST', body: {}, token });
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/** The signed-in user, or null if nobody is signed in (or the login expired). */
export async function getSavedUser(): Promise<User | null> {
  const token = await getToken();
  if (!token) {
    return null;
  }

  const result = await apiRequest<{ user: User }>('/auth/me.php', { token });
  if (result.status === 401) {
    await SecureStore.deleteItemAsync(TOKEN_KEY); // token no longer valid
  }
  return result.ok && result.data.user ? result.data.user : null;
}
