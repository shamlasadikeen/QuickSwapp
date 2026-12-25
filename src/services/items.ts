import { File } from 'expo-file-system';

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
  status?: 'available' | 'borrowed'; // only sent by the Saved gadgets list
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

// =====================================================================
// Add Item
// =====================================================================

export type CampusLocation = {
  location_id: number;
  name: string;
  latitude: number | null;
  longitude: number | null;
};

/** A photo picked on the phone (not uploaded yet). */
export type PickedPhoto = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
};

/** What the student fills in on the Details step. */
export type NewItemDetails = {
  title: string;
  categoryId: number | null;
  locationId: number | null;
  locationNote: string;
  description: string;
  condition: Item['condition'];
  deposit: string;            // text from the input, e.g. "1500"
  lendMinutes: number | null;
};

/** Choices for "How long can it be borrowed?" */
export const DURATION_OPTIONS = [15, 30, 60, 120, 1440, 4320, 10080];

/** Choices for the item condition */
export const CONDITION_OPTIONS: { value: Item['condition']; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
];

export async function fetchLocations() {
  return apiRequest<{ locations: CampusLocation[] }>('/locations/list.php', { token: await getToken() });
}

/** Upload the photos + details. The item is saved as "pending" and a code is emailed. */
export async function createItem(details: NewItemDetails, photos: PickedPhoto[]) {
  const form = new FormData();
  form.append('title', details.title.trim());
  form.append('category_id', String(details.categoryId ?? ''));
  form.append('location_id', String(details.locationId ?? ''));
  form.append('location_note', details.locationNote.trim());
  form.append('description', details.description.trim());
  form.append('condition', details.condition);
  form.append('deposit_amount', details.deposit.trim());
  form.append('lend_minutes', String(details.lendMinutes ?? ''));

  // Expo SDK 58's fetch uploads files given as an expo-file-system File
  photos.forEach((photo) => {
    form.append('photos[]', new File(photo.uri));
  });

  return apiRequest<{ item_id: number; email: string }>('/items/create.php', {
    form,
    token: await getToken(),
  });
}

export async function verifyItemCode(itemId: number, code: string) {
  return apiRequest('/items/verify.php', { method: 'POST', body: { item_id: itemId, code }, token: await getToken() });
}

export async function resendItemCode(itemId: number) {
  return apiRequest<{ wait_seconds: number }>('/items/resend-code.php', {
    method: 'POST',
    body: { item_id: itemId },
    token: await getToken(),
  });
}

export async function publishItem(itemId: number) {
  return apiRequest('/items/publish.php', { method: 'POST', body: { item_id: itemId }, token: await getToken() });
}

// =====================================================================
// Item Details, favourites and borrow requests (Day 2)
// =====================================================================

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'on_loan' | 'returned' | 'lost';

export type ItemDetail = Omit<Item, 'owner' | 'image_url' | 'is_borrowable' | 'is_swappable'> & {
  status: 'pending' | 'available' | 'borrowed' | 'swapped' | 'hidden';
  images: string[];
  owner: {
    user_id: number;
    username: string;
    full_name: string | null;
    course: string | null;
    completed_lends: number;
  };
  is_favourite: boolean;
  my_request: { request_id: number; status: RequestStatus } | null;
};

export async function fetchItemDetail(itemId: number) {
  return apiRequest<{ item: ItemDetail }>(`/items/detail.php?id=${itemId}`, { token: await getToken() });
}

export async function toggleFavourite(itemId: number) {
  return apiRequest<{ is_favourite: boolean }>('/favourites/toggle.php', {
    method: 'POST',
    body: { item_id: itemId },
    token: await getToken(),
  });
}

export async function sendBorrowRequest(itemId: number, message: string) {
  return apiRequest<{ request: { request_id: number; status: RequestStatus } }>('/requests/create.php', {
    method: 'POST',
    body: { item_id: itemId, message: message.trim() },
    token: await getToken(),
  });
}

/** 'like_new' -> "Like new" */
export function formatCondition(condition: Item['condition']): string {
  return CONDITION_OPTIONS.find((option) => option.value === condition)?.label ?? condition;
}

/** The gadgets you saved with the heart (Profile -> Saved gadgets). */
export async function fetchSavedItems() {
  return apiRequest<{ items: Item[] }>('/favourites/list.php', { token: await getToken() });
}

// ---------- My listings (Profile -> My listings) ----------

export type MyListing = {
  item_id: number;
  title: string;
  status: 'pending' | 'available' | 'borrowed' | 'hidden';
  deposit_amount: number;
  lend_minutes: number;
  location: string;
  image_url: string | null;
  pending_requests: number;
  active_status: 'accepted' | 'on_loan' | null;
  times_lent: number;
};

export async function fetchMyListings() {
  return apiRequest<{ items: MyListing[] }>('/items/mine.php', { token: await getToken() });
}

/** pause = hide from Home, resume = show again, delete = remove the listing */
export async function manageListing(itemId: number, action: 'pause' | 'resume' | 'delete') {
  return apiRequest<{ status: string }>('/items/manage.php', {
    method: 'POST',
    body: { item_id: itemId, action },
    token: await getToken(),
  });
}
