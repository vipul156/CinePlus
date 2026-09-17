import { Elysia } from "elysia";
import { movieService } from "./movie.service";
import { errorResponse } from "@common/utils/response.util";

/**
 * Movie routes mounted at /api/v1/movies
 * All endpoints are public reads.
 */
export const movieRoutes = new Elysia({ prefix: "/api/v1/movies", tags: ["Movies"] })
  .onError(({ error, set }) => {
    console.error("❌ Movie route error:", error);
    set.status = 500;
    return errorResponse("Internal server error", "INTERNAL_ERROR");
  })
  .get(
    "/",
    async ({ query }) => {
      const limit = Math.min(parseInt(query.limit || "20", 10) || 20, 50);
      const page = Math.max(parseInt(query.page || "1", 10) || 1, 1);

      const filters: Record<string, unknown> = {};
      if (query.search) filters.searchText = query.search;
      if (query.genre) filters.genres = [query.genre];
      if (query.language) filters.languages = [query.language];
      if (query.minRating) filters.minRating = parseFloat(query.minRating);

      return {
        success: true,
        message: "Movies fetched",
        data: await movieService.searchMovies(
          filters as never,
          query.sortBy,
          query.sortOrder,
          page,
          limit
        ),
      };
    },
    {
      detail: {
        summary: "Search / list movies",
        description: "Filter by search text, genre, language, min rating. Paginated.",
      },
    }
  )
  .get(
    "/now-showing",
    async () => ({
      success: true,
      message: "Now showing movies",
      data: await movieService.getNowShowing(),
    }),
    { detail: { summary: "Now showing movies" } }
  )
  .get(
    "/upcoming",
    async () => ({
      success: true,
      message: "Upcoming movies",
      data: await movieService.getUpcoming(),
    }),
    { detail: { summary: "Upcoming movies" } }
  )
  .get(
    "/trending",
    async () => ({
      success: true,
      message: "Trending movies",
      data: await movieService.getTrending(),
    }),
    { detail: { summary: "Trending movies" } }
  )
  .get(
    "/top-rated",
    async () => ({
      success: true,
      message: "Top rated movies",
      data: await movieService.getTopRated(),
    }),
    { detail: { summary: "Top rated movies" } }
  )
  .get(
    "/genres",
    async () => ({
      success: true,
      message: "Genres",
      data: await movieService.getGenres(),
    }),
    { detail: { summary: "All unique genres" } }
  )
  .get(
    "/languages",
    async () => ({
      success: true,
      message: "Languages",
      data: await movieService.getLanguages(),
    }),
    { detail: { summary: "All unique languages" } }
  )
  .get(
    "/:id/showtimes",
    async ({ params, set, query }) => {
      if (!params.id || params.id.length !== 24) {
        set.status = 400;
        return errorResponse("Invalid movie id", "VALIDATION_ERROR");
      }
      const movie = await movieService.getMovieWithShowtimes(params.id, query.date);
      if (!movie) {
        set.status = 404;
        return errorResponse("Movie not found", "NOT_FOUND");
      }
      return { success: true, message: "Movie with showtimes", data: movie };
    },
    {
      detail: {
        summary: "Movie details with upcoming showtimes",
        description: "Optional ?date=YYYY-MM-DD to filter showtimes by day",
      },
    }
  )
  .get(
    "/:id",
    async ({ params, set }) => {
      if (!params.id || params.id.length !== 24) {
        set.status = 400;
        return errorResponse("Invalid movie id", "VALIDATION_ERROR");
      }
      const movie = await movieService.getMovieById(params.id);
      if (!movie) {
        set.status = 404;
        return errorResponse("Movie not found", "NOT_FOUND");
      }
      return { success: true, message: "Movie fetched", data: movie };
    },
    { detail: { summary: "Movie details by id" } }
  );
