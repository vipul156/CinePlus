export const successResponse = <T>(data: T, message?: string) => ({
  success: true,
  message: message || "Operation successful",
  data,
});

export const errorResponse = (message: string, code?: string) => ({
  success: false,
  message,
  code: code || "ERROR",
});

export const paginatedResponse = <T>(data: T[], page: number, limit: number, total: number) => ({
  success: true,
  data,
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  },
});
