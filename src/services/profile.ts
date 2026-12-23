import { apiRequest } from '@/services/api';
import { getToken, User } from '@/services/auth';

export type MyProfile = {
  user: User;
  profile: { full_name: string | null; course: string | null; phone: string | null; bio: string | null };
  stats: { borrowed: number; lent: number; listed: number; on_time_percent: number | null };
};

/** Your account, profile details and borrowing/lending numbers (Profile tab). */
export async function fetchMyProfile() {
  return apiRequest<MyProfile>('/profile/me.php', { token: await getToken() });
}
