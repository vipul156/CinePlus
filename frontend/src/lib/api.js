/**
 * CinePlus API client
 *
 * - Base URL from VITE_API_URL (defaults to http://localhost:3000)
 * - Attaches the Bearer access token automatically
 * - Retries once through /api/v1/auth/refresh when a request fails with 401
 * - Persists tokens in localStorage under `cineplus.auth`
 *
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} email
 * @property {string} name
 * @property {string|null} [phoneNumber]
 * @property {"CUSTOMER"|"THEATER_OWNER"|"ADMIN"} role
 * @property {boolean} [isEmailVerified]
 * @property {string|null} [profilePicture]
 *
 * @typedef {Object} AuthTokens
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {number} expiresIn
 *
 * @typedef {Object} StoredAuth
 * @property {AuthUser} user
 * @property {AuthTokens} tokens
 * @property {number} savedAt
 */

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const AUTH_STORAGE_KEY = "cineplus.auth";
const REFRESH_THRESHOLD_MS = 30_000; // refresh if access token expires within 30s

// ---------------------------------------------------------------------------
// Token persistence
// ---------------------------------------------------------------------------

/** @returns {StoredAuth|null} */
export const loadStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.tokens?.accessToken || !parsed?.user) return null;
    return /** @type {StoredAuth} */ (parsed);
  } catch {
    return null;
  }
};

/** @param {AuthUser} user @param {AuthTokens} tokens */
export const persistAuth = (user, tokens) => {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, tokens, savedAt: Date.now() }));
};

export const clearStoredAuth = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {string} [code]
   */
  constructor(message, status, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** @param {string} jwt @returns {number|null} expiry in epoch ms */
const decodeExp = (jwt) => {
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

/** @returns {string|null} */
export const getAccessToken = () => loadStoredAuth()?.tokens.accessToken ?? null;

const authHeaders = () => {
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ---------------------------------------------------------------------------
// Refresh flow (single-flight: concurrent 401s share one refresh call)
// ---------------------------------------------------------------------------

/** @type {Promise<StoredAuth|null>|null} */
let refreshPromise = null;

/**
 * Refresh the token pair. No-op (returns stored auth) when the access token
 * is still fresh, unless `force` is set.
 * @param {boolean} [force]
 * @returns {Promise<StoredAuth|null>}
 */
export const refreshTokens = async (force = false) => {
  if (refreshPromise) return refreshPromise;

  const stored = loadStoredAuth();
  if (!stored?.tokens.refreshToken) return null;

  if (!force) {
    const exp = decodeExp(stored.tokens.accessToken);
    if (exp && exp - Date.now() > REFRESH_THRESHOLD_MS) {
      return stored;
    }
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: stored.tokens.refreshToken }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json?.data?.accessToken) return null;
      const { user, ...tokens } = json.data;
      persistAuth(user, tokens);
      return loadStoredAuth();
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

// ---------------------------------------------------------------------------
// Core request helper
// ---------------------------------------------------------------------------

/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, auth?: boolean, signal?: AbortSignal }} [options]
 */
const rawRequest = async (path, { method = "GET", body, auth = true, signal } = {}) => {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(auth ? authHeaders() : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    // non-JSON response body
  }

  if (!res.ok) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status, json?.code);
  }
  return json;
};

/**
 * Authenticated request with one automatic retry after a token refresh
 * @param {string} path
 * @param {{ method?: string, body?: unknown, auth?: boolean, signal?: AbortSignal }} [options]
 */
export const apiRequest = async (path, options = {}) => {
  // Refresh proactively if the access token is expired/nearly expired
  if (options.auth !== false) {
    await refreshTokens();
  }

  try {
    return await rawRequest(path, options);
  } catch (error) {
    const canRetry =
      error instanceof ApiError && error.status === 401 && options.auth !== false && getAccessToken();
    if (!canRetry) throw error;

    const refreshed = await refreshTokens(true);
    if (!refreshed) {
      clearStoredAuth();
      throw error;
    }
    return rawRequest(path, options);
  }
};

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

export const authApi = {
  /** @param {{ name: string, email: string, password: string, phoneNumber?: string }} payload */
  register: async ({ name, email, password, phoneNumber }) => {
    const json = await rawRequest("/api/v1/auth/register", {
      method: "POST",
      auth: false,
      body: { name, email, password, ...(phoneNumber ? { phoneNumber } : {}) },
    });
    const { user, ...tokens } = json.data;
    persistAuth(user, tokens);
    return { user, tokens };
  },

  /** @param {{ email: string, password: string }} payload */
  login: async ({ email, password }) => {
    const json = await rawRequest("/api/v1/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    const { user, ...tokens } = json.data;
    persistAuth(user, tokens);
    return { user, tokens };
  },

  /** @param {{ logoutAll?: boolean }} [options] */
  logout: async ({ logoutAll = false } = {}) => {
    const stored = loadStoredAuth();
    try {
      if (stored) {
        await rawRequest("/api/v1/auth/logout", {
          method: "POST",
          body: { refreshToken: stored.tokens.refreshToken, logoutAll },
        });
      }
    } finally {
      clearStoredAuth();
    }
  },

  me: async () => {
    const json = await apiRequest("/api/v1/auth/me");
    return json.data.user;
  },
};

// ---------------------------------------------------------------------------
// Movies API
// ---------------------------------------------------------------------------

const toCamelMovie = (m) => m;

export const moviesApi = {
  nowShowing: async () => {
    const json = await rawRequest("/api/v1/movies/now-showing", { auth: false });
    return json.data.map(toCamelMovie);
  },

  upcoming: async () => {
    const json = await rawRequest("/api/v1/movies/upcoming", { auth: false });
    return json.data.map(toCamelMovie);
  },

  trending: async () => {
    const json = await rawRequest("/api/v1/movies/trending", { auth: false });
    return json.data.map(toCamelMovie);
  },

  topRated: async () => {
    const json = await rawRequest("/api/v1/movies/top-rated", { auth: false });
    return json.data.map(toCamelMovie);
  },

  search: async ({ search, genre, language, minRating, sortBy, sortOrder, page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (genre) params.set("genre", genre);
    if (language) params.set("language", language);
    if (minRating) params.set("minRating", String(minRating));
    if (sortBy) params.set("sortBy", sortBy);
    if (sortOrder) params.set("sortOrder", sortOrder);
    params.set("page", String(page));
    params.set("limit", String(limit));
    const json = await rawRequest(`/api/v1/movies?${params.toString()}`, { auth: false });
    return json.data; // { movies, pagination }
  },

  genres: async () => {
    const json = await rawRequest("/api/v1/movies/genres", { auth: false });
    return json.data;
  },

  languages: async () => {
    const json = await rawRequest("/api/v1/movies/languages", { auth: false });
    return json.data;
  },

  /** @returns {Promise<{ movie: object, showtimes: object[] }>} */
  details: async (movieId) => {
    const json = await rawRequest(`/api/v1/movies/${movieId}`, { auth: false });
    return json.data;
  },

  /** Movie details plus its upcoming showtimes (groupable by day) */
  detailsWithShowtimes: async (movieId, date) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : "";
    const json = await rawRequest(`/api/v1/movies/${movieId}/showtimes${qs}`, { auth: false });
    return json.data;
  },
};

// ---------------------------------------------------------------------------
// Bookings API
// ---------------------------------------------------------------------------

export const bookingsApi = {
  /** Seat map for a showtime: { showtime, rows, seats, occupiedSeatIds } */
  seatMap: async (showtimeId) => {
    const json = await apiRequest(`/api/v1/bookings/showtimes/${showtimeId}/seats`);
    return json.data;
  },

  create: async ({ showtimeId, seatIds }) => {
    const json = await apiRequest("/api/v1/bookings", {
      method: "POST",
      body: { showtimeId, seatIds },
    });
    return json.data;
  },

  list: async (page = 1, limit = 20) => {
    const json = await apiRequest(`/api/v1/bookings?page=${page}&limit=${limit}`);
    return json.data; // { bookings, pagination }
  },

  get: async (bookingId) => {
    const json = await apiRequest(`/api/v1/bookings/${bookingId}`);
    return json.data;
  },

  cancel: async (bookingId, reason) => {
    const json = await apiRequest(`/api/v1/bookings/${bookingId}/cancel`, {
      method: "POST",
      body: reason ? { reason } : {},
    });
    return json.data;
  },
};

// ---------------------------------------------------------------------------
// Payments API
// ---------------------------------------------------------------------------

export const paymentsApi = {
  intent: async (bookingId) => {
    const json = await apiRequest(`/api/v1/payments/intent/${bookingId}`, { method: "POST" });
    return json.data;
  },

  confirm: async (bookingId, { paymentMethod, cardLast4 } = {}) => {
    const json = await apiRequest(`/api/v1/payments/confirm/${bookingId}`, {
      method: "POST",
      body: {
        paymentMethod: paymentMethod || "card",
        ...(cardLast4 ? { cardLast4 } : {}),
      },
    });
    return json.data; // { booking, payment }
  },
};
