import { apiRequest } from '@/services/api';
import { getToken } from '@/services/auth';

export type Category = {
  category_id: number;
  name: string;
};

export type Item = {
  item_id: number;
  title: string;
  description: string | null;
  condition: 'new' | 'like_new' | 'good' | 'fair';
  deposit_amount: number;
  lend_minutes: number;
  is_borrowable: boolean;
  is_swappable: boolean;
  category: Category;
  location: { name: string; note: string | null; latitude: number | null; longitude: number | null };
  owner: { user_id: number; username: string; email: string };
  is_mine: boolean;
  image_url: string | null;
  created_at: string;
};

export async function fetchCategories() {
  return apiRequest<{ categories: Category[] }>('/categories/list.php', { token: await getToken() });
}

export async function fetchItems(filters: { categoryId?: number | null; search?: string } = {}) {
  const query = new URLSearchParams();
  if (filters.categoryId) query.set('category_id', String(filters.categoryId));
  if (filters.search?.trim()) query.set('search', filters.search.trim());

  const qs = query.toString();
  return apiRequest<{ items: Item[] }>(`/items/list.php${qs ? `?${qs}` : ''}`, {
    token: await getToken(),
  });
}

// ---------- Display helpers ----------

/** 15 -> "15 mins", 60 -> "1 hour", 1440 -> "1 day" */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} mins`;
  if (minutes < 1440) {
    const hours = Math.round(minutes / 60);
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  }
  const days = Math.round(minutes / 1440);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

/** 1500 -> "Rs. 1,500" (Sri Lankan rupees) */
export function formatDeposit(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

/** "Turrent Tower" + "5th Floor" -> "Turrent Tower, 5th Floor" */
export function formatLocation(location: Item['location']): string {
  return location.note ? `${location.name}, ${location.note}` : location.name;
}
