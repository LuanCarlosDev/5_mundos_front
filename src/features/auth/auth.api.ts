import { api } from '@/shared/api/client';
import type {
  AuthResponse,
  FileMetadata,
  MessageResponse,
  UserProfile,
} from '@/shared/api/types';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  cursorColor?: string;
}

export interface UpdateProfileInput {
  name?: string;
  cursorColor?: string;
  avatarFileId?: string | null;
}

export const authApi = {
  login: (data: LoginInput) =>
    api.post<AuthResponse>('/auth/login', data, { skipAuth: true, skipRefresh: true }),

  register: (data: RegisterInput) =>
    api.post<AuthResponse>('/auth/register', data, { skipAuth: true, skipRefresh: true }),

  logout: (refreshToken: string) =>
    api.post<MessageResponse>(
      '/auth/logout',
      { refreshToken },
      { skipAuth: true, skipRefresh: true },
    ),

  logoutAll: () => api.post<MessageResponse>('/auth/logout-all'),

  verifyEmail: (token: string) =>
    api.post<MessageResponse>(
      '/auth/verify-email',
      { token },
      { skipAuth: true, skipRefresh: true },
    ),

  resendVerification: () => api.post<MessageResponse>('/auth/resend-verification'),

  forgotPassword: (email: string) =>
    api.post<MessageResponse>(
      '/auth/forgot-password',
      { email },
      { skipAuth: true, skipRefresh: true },
    ),

  resetPassword: (data: { token: string; newPassword: string }) =>
    api.post<MessageResponse>('/auth/reset-password', data, {
      skipAuth: true,
      skipRefresh: true,
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post<MessageResponse>('/auth/change-password', data),

  getMe: () => api.get<UserProfile>('/users/me'),

  updateMe: (data: UpdateProfileInput) => api.patch<UserProfile>('/users/me', data),

  getFileMetadata: (fileId: string) => api.get<FileMetadata>(`/files/${fileId}`),

  uploadAvatar: (file: File) => api.uploadFile({ file, category: 'AVATAR' }),
};
