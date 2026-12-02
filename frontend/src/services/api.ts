import axios from 'axios';
import type {
  AdminAnalytics,
  AuthResponse,
  FlowerSpecies,
  ModelDetail,
  PredictionHistoryItem,
  PredictionResult,
  User,
  UserDashboardStats,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('floravision_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string' || response.data === null || typeof response.data !== 'object') {
      return Promise.reject(
        new Error(
          'Backend API returned a non-JSON response (for example, static HTML). Ensure the Flask server is running and VITE_API_URL is configured.'
        )
      );
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function extractApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: string; message?: string; details?: string }
      | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (error.code === 'ECONNABORTED') {
      return 'The AI inference request timed out. Please try again.';
    }
    if (!error.response) {
      return 'Unable to reach the Flask AI backend server. Ensure it is running on port 5001.';
    }
  }
  if (error instanceof Error) return error.message;
  return 'An unexpected error occurred.';
}

export const authService = {
  async register(full_name: string, email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/api/register', { full_name, email, password });
    return res.data;
  },
  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/api/login', { email, password });
    return res.data;
  },
  async me(): Promise<{ user: User }> {
    const res = await api.get<{ user: User }>('/api/me');
    return res.data;
  },
};

export const predictionService = {
  async predict(
    file: File,
    modelName: string,
    onProgress?: (percent: number) => void
  ): Promise<PredictionResult> {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('model_name', modelName);

    const res = await api.post<PredictionResult>('/api/predict', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt) => {
        if (evt.total && onProgress) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    });
    return res.data;
  },

  async getHistory(): Promise<{
    history: PredictionHistoryItem[];
    stats: UserDashboardStats;
  }> {
    const res = await api.get<{
      history: PredictionHistoryItem[];
      stats: UserDashboardStats;
    }>('/api/history');
    return res.data;
  },
};

export const flowerService = {
  async getAll(search?: string, category?: string): Promise<{
    flowers: FlowerSpecies[];
    categories: string[];
  }> {
    const res = await api.get<{ flowers: FlowerSpecies[]; categories: string[] }>('/api/flowers', {
      params: { search: search || undefined, category: category || undefined },
    });
    return res.data;
  },
  async getById(id: number): Promise<{ flower: FlowerSpecies }> {
    const res = await api.get<{ flower: FlowerSpecies }>(`/api/flowers/${id}`);
    return res.data;
  },
};

export const modelService = {
  async getModels(): Promise<{
    models: ModelDetail[];
    best_model: string | null;
    comparison_chart: string | null;
    models_trained: boolean;
  }> {
    const res = await api.get<{
      models: ModelDetail[];
      best_model: string | null;
      comparison_chart: string | null;
      models_trained: boolean;
    }>('/api/models');
    return res.data;
  },
};

export const adminService = {
  async getAnalytics(): Promise<AdminAnalytics> {
    const res = await api.get<AdminAnalytics>('/api/admin/analytics');
    return res.data;
  },
  async updateUserRole(userId: number, role: 'user' | 'admin'): Promise<{ user: User }> {
    const res = await api.patch<{ user: User }>(`/api/admin/users/${userId}/role`, { role });
    return res.data;
  },
};
