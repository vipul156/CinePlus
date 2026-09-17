import { createContext, useState, useContext, useEffect } from "react";
import { moviesApi } from "../lib/api";

export const AppContext = createContext();

/**
 * Global app data: movie catalog loaded from the backend API.
 * If the backend is unreachable (e.g. backend not running yet), falls back to
 * the static JSON files in /public so the UI stays browsable.
 */
export const AppProvider = ({ children }) => {
  const [playingMovies, setPlayingMovies] = useState();
  const [upcomingMovies, setUpcomingMovies] = useState();
  const [topRatedMovies, setTopRatedMovies] = useState();
  const [nowBookingMovies, setNowBookingMovies] = useState();
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadFallback = async () => {
      try {
        const [npRes, csRes, trRes] = await Promise.all([
          fetch("./NowPlaying.json"),
          fetch("./ComingSoon.json"),
          fetch("./TopRated.json"),
        ]);
        const [np, cs, tr] = await Promise.all([npRes.json(), csRes.json(), trRes.json()]);
        if (cancelled) return;
        setPlayingMovies(np.results ?? []);
        setUpcomingMovies(cs.results ?? []);
        setTopRatedMovies(tr.results ?? []);
        setUsingFallback(true);
      } catch (err) {
        console.error("Failed to load fallback catalog:", err);
        if (!cancelled) {
          setPlayingMovies([]);
          setUpcomingMovies([]);
          setTopRatedMovies([]);
        }
      }
    };

    const load = async () => {
      try {
        const [now, upcoming, top] = await Promise.all([
          moviesApi.nowShowing(),
          moviesApi.upcoming(),
          moviesApi.topRated(),
        ]);
        if (cancelled) return;
        setPlayingMovies(now);
        setUpcomingMovies(upcoming);
        setTopRatedMovies(top);
        setUsingFallback(false);
      } catch {
        // Backend offline — degrade gracefully to bundled JSON
        await loadFallback();
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AppContext.Provider
      value={{
        playingMovies,
        upcomingMovies,
        topRatedMovies,
        nowBookingMovies,
        setNowBookingMovies,
        usingFallback,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  return useContext(AppContext);
};

export default AppProvider;
