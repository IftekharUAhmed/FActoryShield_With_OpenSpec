import { http } from '@/services/http';

/**
 * Wire shape for `GET /api/v1/admin/users` — mirrors
 * FactoryShield.Application.Admin.Dtos.UserSummaryDto.
 *
 * Server-side authorization: the controller is decorated with
 * `[Authorize(Roles = RoleNames.Administrator)]` (see AdminController). The
 * frontend guards `/admin` with the same role at the route level, so a
 * non-admin attempting to call this endpoint will receive 403 — rendered as
 * an ErrorState in the page below.
 */
export interface AdminUserSummary {
  id: string;
  username: string | null;
  email: string | null;
  displayName: string | null;
  isActive: boolean;
  roles: string[];
}

/**
 * Wire shape for `GET /api/v1/admin/factories` — mirrors
 * FactoryShield.Application.Admin.Dtos.FactoryDto.
 */
export interface AdminFactorySummary {
  id: string;
  code: string;
  name: string;
  timezone: string | null;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export const adminApi = {
  async listUsers(opts?: { skip?: number; take?: number }): Promise<AdminUserSummary[]> {
    const res = await http.get<AdminUserSummary[]>('/admin/users', {
      params: {
        skip: opts?.skip ?? 0,
        take: opts?.take ?? 50,
      },
    });
    return res.data;
  },

  async listFactories(opts?: { includeInactive?: boolean }): Promise<AdminFactorySummary[]> {
    const res = await http.get<AdminFactorySummary[]>('/admin/factories', {
      params: {
        includeInactive: opts?.includeInactive ?? false,
      },
    });
    return res.data;
  },
};