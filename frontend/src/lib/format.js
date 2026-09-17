/**
 * Shared frontend helpers for movie data and formatting.
 */

const TMDB_BASE = "https://image.tmdb.org/t/p";

/**
 * Resolve the best poster URL for a movie, whether it comes from the backend
 * ({ posterImages: { thumbnail|medium|large|original } }) or the static JSON
 * fallback ({ poster_path }).
 */
export const posterUrl = (movie, size = "medium") => {
  if (!movie) return null;
  if (movie.posterImages) {
    const { thumbnail, medium, large, original } = movie.posterImages;
    if (size === "thumbnail") return thumbnail || medium || large || original || null;
    if (size === "large") return large || original || medium || thumbnail || null;
    return medium || large || thumbnail || original || null;
  }
  if (movie.poster_path) {
    const sizePath =
      size === "thumbnail" ? "w200" : size === "large" ? "w780" : "w500";
    return `${TMDB_BASE}/${sizePath}/${movie.poster_path}`;
  }
  return null;
};

/** Resolve a backdrop image URL if present. */
export const backdropUrl = (movie, size = "w1280") => {
  if (!movie) return null;
  if (movie.backdrop_path) return `${TMDB_BASE}/${size}/${movie.backdrop_path}`;
  if (movie.backdropImages?.large) return movie.backdropImages.large;
  return null;
};

/** Genre name for TMDB genre ids (static JSON fallback only). */
export const genreName = (idOrName, map = {}) => {
  if (typeof idOrName === "string") return idOrName;
  return map[idOrName] ?? "Movie";
};

/** "2026-03-15T19:00:00Z" -> "7:00 PM" (local time) */
export const formatTime = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

/** ISO date -> "Mon, Mar 15" */
export const formatDate = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

/** ISO date -> "2026-03-15" for <input type="date"> and API date filters */
export const toDateInputValue = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** ISO -> "Mar 15, 2026" */
export const formatLongDate = (iso) => {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount ?? 0);

/** Duration in minutes -> "2h 22m" */
export const formatDuration = (minutes) => {
  if (!minutes && minutes !== 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};
