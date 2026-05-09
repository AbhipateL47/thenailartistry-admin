import apiClient from '@/api/client';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  role: 'customer' | 'admin' | 'manager';
  addresses?: unknown[];
  wishlistCount?: number;
  isEmailVerified?: boolean;
  createdAt?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  data?: { user: any };
}

export const adminAuthService = {
  async getMe(): Promise<AdminUser> {
    const response = await apiClient.get<{ success: boolean; data: { user: AdminUser } }>(
      '/api/v1/admin/auth/me',
    );
    if (!response.data.success) {
      throw new Error('Failed to fetch current user');
    }
    return response.data.data.user;
  },

  async login(data: LoginData): Promise<{ user: AdminUser }> {
    const response = await apiClient.post<LoginResponse>('/api/v1/admin/auth/login', data);
    if (!response.data.success) {
      throw new Error(response.data.message || 'Login failed');
    }
    return response.data.data as { user: AdminUser };
  },
};
