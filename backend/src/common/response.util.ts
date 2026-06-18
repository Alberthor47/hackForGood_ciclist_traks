export interface ApiResponse<T> {
  data: T;
  meta: {
    version: string;
    timestamp: string;
  };
}

export interface PaginatedApiResponse<T> {
  data: T[];
  meta: {
    version: string;
    timestamp: string;
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiError {
  errors: Array<{ code: string; message: string }>;
  meta: {
    version: string;
    timestamp: string;
  };
}

const API_VERSION = 'v1';

export function wrapResponse<T>(data: T): ApiResponse<T> {
  return {
    data,
    meta: { version: API_VERSION, timestamp: new Date().toISOString() },
  };
}

export function wrapPaginated<T>(
  data: T[],
  page: number,
  limit: number,
  total: number,
): PaginatedApiResponse<T> {
  return {
    data,
    meta: { version: API_VERSION, timestamp: new Date().toISOString(), page, limit, total },
  };
}
