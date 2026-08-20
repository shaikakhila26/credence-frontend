import axios from 'axios';
import { supabase } from './supabaseClient';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:5000/api',

  headers: {
    'Content-Type': 'application/json',
  },
});

/*
 * ---------------------------------------------------------
 * REQUEST INTERCEPTOR
 * ---------------------------------------------------------
 *
 * Gets the CURRENT Supabase session immediately before
 * every API request.
 *
 * This prevents us from accidentally using an old token.
 */
api.interceptors.request.use(
  async (config) => {
    try {
      const {
        data,
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.warn(
          '[API] Could not read Supabase session:',
          error.message
        );

        return config;
      }

      const session = data?.session;
      const token = session?.access_token;

      if (token) {
        config.headers = config.headers || {};

        config.headers.Authorization =
          `Bearer ${token}`;
      }

      return config;
    } catch (error) {
      console.error(
        '[API] Session lookup failed:',
        error
      );

      return config;
    }
  },

  (error) => {
    return Promise.reject(error);
  }
);

/*
 * ---------------------------------------------------------
 * RESPONSE INTERCEPTOR
 * ---------------------------------------------------------
 *
 * If an authenticated request returns 401:
 *
 * 1. Refresh the Supabase session.
 * 2. Get the new access token.
 * 3. Retry the original request ONCE.
 *
 * This prevents infinite retry loops.
 */
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._authRetry
    ) {
      return Promise.reject(error);
    }

    /*
     * Don't retry public authentication endpoints.
     */
    const publicAuthPaths = [
      '/auth/signup',
      '/auth/login',
      '/auth/phone/request-otp',
      '/auth/phone/resend-otp',
      '/auth/phone/verify-otp',
    ];

    const requestUrl =
      originalRequest.url || '';

    const isPublicAuthRequest =
      publicAuthPaths.some((path) =>
        requestUrl.includes(path)
      );

    if (isPublicAuthRequest) {
      return Promise.reject(error);
    }

    originalRequest._authRetry = true;

    try {
      const {
        data,
        error: refreshError,
      } = await supabase.auth.refreshSession();

      if (
        refreshError ||
        !data?.session?.access_token
      ) {
        console.warn(
          '[API] Could not refresh Supabase session:',
          refreshError?.message || 'No session'
        );

        return Promise.reject(error);
      }

      const newToken =
        data.session.access_token;

      originalRequest.headers =
        originalRequest.headers || {};

      originalRequest.headers.Authorization =
        `Bearer ${newToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      console.error(
        '[API] Session refresh failed:',
        refreshError
      );

      return Promise.reject(error);
    }
  }
);

export default api;