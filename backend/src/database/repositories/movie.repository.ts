import { Prisma, Movie } from "@prisma/client";
import { prisma } from "../prisma.service";

export interface CreateMovieData {
  title: string;
  description: string;
  duration: number;
  genres: string[];
  rating: string;
  releaseDate: Date;
  languages: string[];
  posterImages: any;
  trailerUrls?: string[];
  cast?: any[];
  crew?: any[];
}

export interface UpdateMovieData {
  title?: string;
  description?: string;
  duration?: number;
  genres?: string[];
  rating?: string;
  releaseDate?: Date;
  languages?: string[];
  posterImages?: any;
  trailerUrls?: string[];
  cast?: any[];
  crew?: any[];
  averageRating?: number;
  totalReviews?: number;
  trendingScore?: number;
}

export interface MovieSearchFilters {
  searchText?: string;
  genres?: string[];
  languages?: string[];
  rating?: string;
  releaseDateFrom?: Date;
  releaseDateTo?: Date;
  minRating?: number;
  maxRating?: number;
}

export interface MovieSortOptions {
  sortBy?: "releaseDate" | "rating" | "title" | "trendingScore";
  sortOrder?: "asc" | "desc";
}

export class MovieRepository {
  /**
   * Create a new movie
   */
  async create(data: CreateMovieData): Promise<Movie> {
    return prisma.movie.create({
      data: {
        title: data.title,
        description: data.description,
        duration: data.duration,
        genres: data.genres,
        rating: data.rating,
        releaseDate: data.releaseDate,
        languages: data.languages,
        posterImages: data.posterImages,
        trailerUrls: data.trailerUrls || [],
        cast: data.cast || [],
        crew: data.crew || [],
      },
    });
  }

  /**
   * Find movie by ID (excluding soft-deleted)
   */
  async findById(id: string): Promise<Movie | null> {
    return prisma.movie.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  /**
   * Update movie
   */
  async update(id: string, data: UpdateMovieData): Promise<Movie> {
    return prisma.movie.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete movie
   */
  async softDelete(id: string): Promise<Movie> {
    return prisma.movie.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Search movies with filters, sorting, and pagination
   */
  async search(
    filters: MovieSearchFilters,
    sortOptions: MovieSortOptions = {},
    page: number = 1,
    limit: number = 20
  ): Promise<{ movies: Movie[]; total: number }> {
    const where: Prisma.MovieWhereInput = {
      deletedAt: null,
    };

    // Text search on title and description
    if (filters.searchText) {
      where.OR = [
        { title: { contains: filters.searchText, mode: "insensitive" } },
        { description: { contains: filters.searchText, mode: "insensitive" } },
      ];
    }

    // Genre filter
    if (filters.genres && filters.genres.length > 0) {
      where.genres = {
        hasSome: filters.genres,
      };
    }

    // Language filter
    if (filters.languages && filters.languages.length > 0) {
      where.languages = {
        hasSome: filters.languages,
      };
    }

    // Rating filter
    if (filters.rating) {
      where.rating = filters.rating;
    }

    // Release date range filter
    if (filters.releaseDateFrom || filters.releaseDateTo) {
      where.releaseDate = {};
      if (filters.releaseDateFrom) {
        where.releaseDate.gte = filters.releaseDateFrom;
      }
      if (filters.releaseDateTo) {
        where.releaseDate.lte = filters.releaseDateTo;
      }
    }

    // Average rating range filter
    if (filters.minRating !== undefined || filters.maxRating !== undefined) {
      where.averageRating = {};
      if (filters.minRating !== undefined) {
        where.averageRating.gte = filters.minRating;
      }
      if (filters.maxRating !== undefined) {
        where.averageRating.lte = filters.maxRating;
      }
    }

    // Sorting
    const orderBy: Prisma.MovieOrderByWithRelationInput = {};
    const sortBy = sortOptions.sortBy || "releaseDate";
    const sortOrder = sortOptions.sortOrder || "desc";

    switch (sortBy) {
      case "releaseDate":
        orderBy.releaseDate = sortOrder;
        break;
      case "rating":
        orderBy.averageRating = sortOrder;
        break;
      case "title":
        orderBy.title = sortOrder;
        break;
      case "trendingScore":
        orderBy.trendingScore = sortOrder;
        break;
    }

    const [movies, total] = await Promise.all([
      prisma.movie.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
      }),
      prisma.movie.count({ where }),
    ]);

    return { movies, total };
  }

  /**
   * Find movies by genre
   */
  async findByGenre(
    genre: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ movies: Movie[]; total: number }> {
    return this.search({ genres: [genre] }, {}, page, limit);
  }

  /**
   * Find movies by language
   */
  async findByLanguage(
    language: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ movies: Movie[]; total: number }> {
    return this.search({ languages: [language] }, {}, page, limit);
  }

  /**
   * Get trending movies
   */
  async getTrending(limit: number = 10): Promise<Movie[]> {
    return prisma.movie.findMany({
      where: {
        deletedAt: null,
      },
      orderBy: {
        trendingScore: "desc",
      },
      take: limit,
    });
  }

  /**
   * Update trending score
   */
  async updateTrendingScore(id: string, score: number): Promise<Movie> {
    return prisma.movie.update({
      where: { id },
      data: {
        trendingScore: score,
      },
    });
  }

  /**
   * Get movies for recommendations based on genres
   */
  async getRecommendationsByGenres(
    genres: string[],
    excludeMovieIds: string[] = [],
    limit: number = 10
  ): Promise<Movie[]> {
    return prisma.movie.findMany({
      where: {
        deletedAt: null,
        id: {
          notIn: excludeMovieIds,
        },
        genres: {
          hasSome: genres,
        },
      },
      orderBy: [{ averageRating: "desc" }, { trendingScore: "desc" }],
      take: limit,
    });
  }

  /**
   * Get now showing movies (released and have active showtimes)
   */
  async getNowShowing(limit: number = 20): Promise<Movie[]> {
    const now = new Date();

    return prisma.movie.findMany({
      where: {
        deletedAt: null,
        releaseDate: {
          lte: now,
        },
        showtimes: {
          some: {
            startTime: {
              gte: now,
            },
            status: "ACTIVE",
          },
        },
      },
      orderBy: {
        releaseDate: "desc",
      },
      take: limit,
    });
  }

  /**
   * Get upcoming movies (not yet released)
   */
  async getUpcoming(limit: number = 20): Promise<Movie[]> {
    const now = new Date();

    return prisma.movie.findMany({
      where: {
        deletedAt: null,
        releaseDate: {
          gt: now,
        },
      },
      orderBy: {
        releaseDate: "asc",
      },
      take: limit,
    });
  }

  /**
   * Update movie rating statistics
   */
  async updateRatingStats(id: string, averageRating: number, totalReviews: number): Promise<Movie> {
    return prisma.movie.update({
      where: { id },
      data: {
        averageRating,
        totalReviews,
      },
    });
  }

  /**
   * Search movies by cast or crew
   */
  async searchByCastOrCrew(
    searchTerm: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{ movies: Movie[]; total: number }> {
    // MongoDB doesn't support full-text search on JSON arrays easily
    // We'll fetch all movies and filter in memory for this use case
    const allMovies = await prisma.movie.findMany({
      where: {
        deletedAt: null,
      },
    });

    const filteredMovies = allMovies.filter((movie) => {
      const castMatch = Array.isArray(movie.cast)
        ? movie.cast.some((member: any) =>
            member.name?.toLowerCase().includes(searchTerm.toLowerCase())
          )
        : false;

      const crewMatch = Array.isArray(movie.crew)
        ? movie.crew.some((member: any) =>
            member.name?.toLowerCase().includes(searchTerm.toLowerCase())
          )
        : false;

      return castMatch || crewMatch;
    });

    const total = filteredMovies.length;
    const startIndex = (page - 1) * limit;
    const movies = filteredMovies.slice(startIndex, startIndex + limit);

    return { movies, total };
  }

  /**
   * Get all unique genres
   */
  async getAllGenres(): Promise<string[]> {
    const movies = await prisma.movie.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        genres: true,
      },
    });

    const genresSet = new Set<string>();
    movies.forEach((movie) => {
      movie.genres.forEach((genre) => genresSet.add(genre));
    });

    return Array.from(genresSet).sort();
  }

  /**
   * Get all unique languages
   */
  async getAllLanguages(): Promise<string[]> {
    const movies = await prisma.movie.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        languages: true,
      },
    });

    const languagesSet = new Set<string>();
    movies.forEach((movie) => {
      movie.languages.forEach((language) => languagesSet.add(language));
    });

    return Array.from(languagesSet).sort();
  }

  /**
   * Get movie with showtimes
   */
  async findByIdWithShowtimes(id: string): Promise<Movie | null> {
    return prisma.movie.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        showtimes: {
          where: {
            startTime: {
              gte: new Date(),
            },
            status: "ACTIVE",
          },
          include: {
            screen: {
              include: {
                theater: true,
              },
            },
          },
          orderBy: {
            startTime: "asc",
          },
        },
      },
    });
  }

  /**
   * Get movie with reviews
   */
  async findByIdWithReviews(
    id: string,
    page: number = 1,
    limit: number = 10
  ): Promise<Movie | null> {
    return prisma.movie.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        reviews: {
          where: {
            isFlagged: false,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                profilePicture: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          skip: (page - 1) * limit,
          take: limit,
        },
      },
    });
  }

  /**
   * Bulk update trending scores
   */
  async bulkUpdateTrendingScores(updates: Array<{ id: string; score: number }>): Promise<void> {
    await prisma.$transaction(
      updates.map((update) =>
        prisma.movie.update({
          where: { id: update.id },
          data: { trendingScore: update.score },
        })
      )
    );
  }
}

export const movieRepository = new MovieRepository();
