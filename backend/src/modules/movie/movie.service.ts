import { cacheService, CacheKeys, CacheTTL } from "@cache/cache.service";
import { movieRepository } from "@database/repositories/movie.repository";
import type { Movie, Showtime } from "@prisma/client";
import type { MovieSearchFilters } from "@database/repositories/movie.repository";

/**
 * Movie service — catalog reads with cache-aside on hot paths.
 * Response shapes are camelCase JSON-safe (dates as ISO strings).
 */
export class MovieService {
  private toDTO(movie: Movie) {
    return {
      id: movie.id,
      title: movie.title,
      description: movie.description,
      duration: movie.duration,
      genres: movie.genres,
      rating: movie.rating,
      releaseDate: movie.releaseDate.toISOString(),
      languages: movie.languages,
      posterImages: movie.posterImages,
      trailerUrls: movie.trailerUrls,
      cast: movie.cast,
      crew: movie.crew,
      averageRating: movie.averageRating,
      totalReviews: movie.totalReviews,
      trendingScore: movie.trendingScore,
    };
  }

  async getNowShowing(limit = 20) {
    const cached = await cacheService.get<ReturnType<MovieService["toDTO"]>[]>(
      CacheKeys.movieList(1, limit)
    );
    if (cached) return cached;

    const { movies } = await movieRepository.search(
      { releaseDateTo: new Date() },
      { sortBy: "trendingScore", sortOrder: "desc" },
      1,
      limit
    );
    const dtos = movies.map((m) => this.toDTO(m));
    await cacheService.set(CacheKeys.movieList(1, limit), dtos, CacheTTL.MOVIE);
    return dtos;
  }

  async getUpcoming(limit = 20) {
    const cached = await cacheService.get<ReturnType<MovieService["toDTO"]>[]>(
      `cache:movies:upcoming:${limit}`
    );
    if (cached) return cached;

    const { movies } = await movieRepository.search(
      { releaseDateFrom: new Date() },
      { sortBy: "releaseDate", sortOrder: "asc" },
      1,
      limit
    );
    const dtos = movies.map((m) => this.toDTO(m));
    await cacheService.set(`cache:movies:upcoming:${limit}`, dtos, CacheTTL.MOVIE);
    return dtos;
  }

  async getTrending(limit = 20) {
    const cached = await cacheService.get<ReturnType<MovieService["toDTO"]>[]>(
      CacheKeys.trending()
    );
    if (cached) return cached;

    const movies = await movieRepository.getTrending(limit);
    const dtos = movies.map((m) => this.toDTO(m));
    await cacheService.set(CacheKeys.trending(), dtos, CacheTTL.MOVIE);
    return dtos;
  }

  async getTopRated(limit = 20) {
    const cached = await cacheService.get<ReturnType<MovieService["toDTO"]>[]>(
      `cache:movies:top-rated:${limit}`
    );
    if (cached) return cached;

    const { movies } = await movieRepository.search(
      {},
      { sortBy: "rating", sortOrder: "desc" },
      1,
      limit
    );
    const dtos = movies.map((m) => this.toDTO(m));
    await cacheService.set(`cache:movies:top-rated:${limit}`, dtos, CacheTTL.MOVIE);
    return dtos;
  }

  async searchMovies(filters: MovieSearchFilters, sortBy?: string, sortOrder?: string, page = 1, limit = 20) {
    const sortOptions = {
      sortBy: (sortBy as "releaseDate" | "rating" | "title" | "trendingScore") || "releaseDate",
      sortOrder: (sortOrder as "asc" | "desc") || "desc",
    };
    const { movies, total } = await movieRepository.search(filters, sortOptions, page, limit);
    return {
      movies: movies.map((m) => this.toDTO(m)),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getMovieById(id: string) {
    const cached = await cacheService.get<ReturnType<MovieService["toDTO"]>>(
      CacheKeys.movie(id)
    );
    if (cached) return cached;

    const movie = await movieRepository.findById(id);
    if (!movie) return null;

    const dto = this.toDTO(movie);
    await cacheService.set(CacheKeys.movie(id), dto, CacheTTL.MOVIE);
    return dto;
  }

  async getMovieWithShowtimes(id: string, date?: string) {
    const movie = await movieRepository.findByIdWithShowtimes(id);
    if (!movie) return null;

    type ShowtimeWithScreen = Showtime & {
      screen: { id: string; screenNumber: number; screenType: string; theater: { id: string; name: string; city: string } };
    };
    let showtimes: ShowtimeWithScreen[] =
      (movie as unknown as { showtimes?: ShowtimeWithScreen[] }).showtimes ?? [];
    if (date) {
      const dayStart = new Date(`${date}T00:00:00`);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);
      showtimes = showtimes.filter((s) => {
        const t = new Date(s.startTime);
        return t >= dayStart && t < dayEnd;
      });
    }

    return {
      ...this.toDTO(movie),
      showtimes: showtimes.map((s) => ({
        id: s.id,
        movieId: s.movieId,
        screenId: s.screenId,
        startTime: s.startTime.toISOString(),
        endTime: s.endTime.toISOString(),
        basePrice: s.basePrice,
        availableSeats: s.availableSeats,
        totalSeats: s.totalSeats,
        status: s.status,
        screen: {
          id: s.screen.id,
          screenNumber: s.screen.screenNumber,
          screenType: s.screen.screenType,
          theater: {
            id: s.screen.theater.id,
            name: s.screen.theater.name,
            city: s.screen.theater.city,
          },
        },
      })),
    };
  }

  async getGenres() {
    const cached = await cacheService.get<string[]>("cache:movies:genres");
    if (cached) return cached;
    const genres = await movieRepository.getAllGenres();
    await cacheService.set("cache:movies:genres", genres, CacheTTL.MOVIE);
    return genres;
  }

  async getLanguages() {
    const cached = await cacheService.get<string[]>("cache:movies:languages");
    if (cached) return cached;
    const languages = await movieRepository.getAllLanguages();
    await cacheService.set("cache:movies:languages", languages, CacheTTL.MOVIE);
    return languages;
  }
}

export const movieService = new MovieService();
