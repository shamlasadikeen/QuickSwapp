import { API_BASE_URL } from '@/constants/api';

// Error messages for each form field, e.g. { email: 'This email is already registered.' }
export type FieldErrors = Record<string, string>;

export type ApiResult<T> = {
  ok: boolean;          // true when the server said success
  status: number;       // HTTP status code (0 = could not reach the server)
  message: string;      // message to show the user
  data: Partial<T>;     // the "data" part of the server's reply
  errors: FieldErrors;  // field errors (empty if none)
};

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: Record<string, unknown>;
  token?: string | null;
};

const TIMEOUT_MS = 15000;

/** Call one PHP API file, e.g. apiRequest('/auth/login.php', { method: 'POST', body: {...} }) */
export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  { method = 'GET', body, token }: RequestOptions = {},
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(API_BASE_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    let json: { success?: boolean; message?: string; data?: Partial<T> & { errors?: FieldErrors } };
    try {
      json = await response.json();
    } catch {
      return failure(response.status, 'Unexpected reply from the server. Please try again.');
    }

    const { errors = {}, ...data } = json.data ?? {};
    return {
      ok: response.ok && json.success === true,
      status: response.status,
      message: json.message ?? '',
      data: data as Partial<T>,
      errors,
    };
  } catch {
    return failure(
      0,
      "Can't reach the server. Check XAMPP is running and your phone is on the same Wi-Fi as your PC.",
    );
  } finally {
    clearTimeout(timer);
  }
}

function failure<T>(status: number, message: string): ApiResult<T> {
  return { ok: false, status, message, data: {}, errors: {} };
}
