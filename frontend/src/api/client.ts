import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: false,
});

// ── Types ─────────────────────────────────────────────────────────────────────

export type GeometryType = 'Point' | 'LineString' | 'Polygon';

export interface GeoJsonGeometry {
  type: GeometryType;
  coordinates: number[] | number[][] | number[][][];
}

export type ProposalCategory =
  | 'cycling_infrastructure'
  | 'safety'
  | 'services'
  | 'connectivity'
  | 'other';

export type ProposalStatus = 'published' | 'hidden' | 'rejected';

export interface Proposal {
  id: string;
  title: string;
  description: string;
  category: ProposalCategory;
  location: GeoJsonGeometry;
  status: ProposalStatus;
  creatorDisplayName: string;
  supportCount: number;
  tags: string[];
  moderationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HeatmapPoint {
  lat: number;
  lng: number;
  category: ProposalCategory;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    version: string;
    timestamp: string;
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiResponse<T> {
  data: T;
  meta: { version: string; timestamp: string };
}

export interface ListProposalsParams {
  page?: number;
  limit?: number;
  category?: ProposalCategory;
  bbox?: string;
}

export interface CreateProposalPayload {
  title: string;
  description: string;
  category: ProposalCategory;
  location: GeoJsonGeometry;
  tags?: string[];
}

// ── API calls ─────────────────────────────────────────────────────────────────

export const proposalsApi = {
  list: (params?: ListProposalsParams) =>
    api.get<PaginatedResponse<Proposal>>('/proposals', { params }),

  getOne: (id: string) =>
    api.get<ApiResponse<Proposal>>(`/proposals/${id}`),

  getHeatmap: () =>
    api.get<ApiResponse<HeatmapPoint[]>>('/proposals/heatmap'),

  create: (payload: CreateProposalPayload) =>
    api.post<ApiResponse<Proposal>>('/proposals', payload),

  update: (id: string, payload: Partial<CreateProposalPayload>) =>
    api.patch<ApiResponse<Proposal>>(`/proposals/${id}`, payload),

  delete: (id: string) =>
    api.delete<ApiResponse<{ id: string }>>(`/proposals/${id}`),

  moderate: (id: string, action: 'hide' | 'restore' | 'reject', reason: string) =>
    api.post<ApiResponse<{ id: string; status: string }>>(`/proposals/${id}/moderate`, { action, reason }),
};
