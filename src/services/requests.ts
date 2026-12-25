import { apiRequest } from '@/services/api';
import { getToken } from '@/services/auth';
import { RequestStatus } from '@/services/items';

export type BorrowRequest = {
  request_id: number;
  status: RequestStatus;
  message: string | null;
  deposit_amount: number;
  lend_minutes: number;
  deposit_status: 'not_paid' | 'held' | 'refunded' | 'kept';
  qr_token: string | null; // only for the borrower, once accepted
  created_at: string;
  handed_over_at: string | null;
  due_at: string | null;
  returned_at: string | null;
  due_in_seconds: number | null; // worked out by the server
  return_condition: ReturnCondition | null;
  returned_on_time: boolean | null;
  item: { item_id: number; title: string; location: string; image_url: string | null };
  owner: { user_id: number; username: string };
  borrower: { user_id: number; username: string; full_name: string | null; course: string | null };
};

export type Role = 'borrowing' | 'lending';
export type ReturnCondition = 'same' | 'minor_wear' | 'damaged';

export const RETURN_CONDITIONS: { value: ReturnCondition; label: string }[] = [
  { value: 'same', label: 'Same as before' },
  { value: 'minor_wear', label: 'Minor wear' },
  { value: 'damaged', label: 'Damaged' },
];

/** Requests you sent ('borrowing') or requests for your items ('lending'). */
export async function fetchRequests(role: Role) {
  return apiRequest<{ requests: BorrowRequest[] }>(`/requests/list.php?role=${role}`, { token: await getToken() });
}

export async function respondToRequest(requestId: number, action: 'accept' | 'decline') {
  return apiRequest<{ status: RequestStatus }>('/requests/respond.php', {
    method: 'POST',
    body: { request_id: requestId, action },
    token: await getToken(),
  });
}

export async function cancelRequest(requestId: number) {
  return apiRequest<{ status: RequestStatus }>('/requests/cancel.php', {
    method: 'POST',
    body: { request_id: requestId },
    token: await getToken(),
  });
}

/** The lender scanned the borrower's QR code. */
export async function completeHandover(qrToken: string) {
  return apiRequest<{ request_id: number; item: string; borrower: string; due_time: string; lend_minutes: number }>(
    '/requests/handover.php',
    { method: 'POST', body: { qr_token: qrToken }, token: await getToken() },
  );
}

/** 3600 -> "1 h 0 min left", -300 -> "5 min late" */
export function formatTimeLeft(seconds: number): string {
  const late = seconds < 0;
  const total = Math.abs(Math.round(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const text = hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
  return late ? `${text} late` : `${text} left`;
}

/** The phone's clock time "due_in_seconds" from now, e.g. "14:35". */
export function dueClockTime(secondsFromNow: number): string {
  const due = new Date(Date.now() + secondsFromNow * 1000);
  return `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`;
}

/** The lender confirms the gadget came back. */
export async function confirmReturn(
  requestId: number,
  condition: ReturnCondition,
  deposit: 'refund' | 'keep',
  report?: { details: string },
) {
  return apiRequest<{ on_time: boolean; minutes_late: number; deposit_status: string; errors: Record<string, string> }>(
    '/requests/return.php',
    {
      method: 'POST',
      body: { request_id: requestId, condition, deposit, report: !!report, report_details: report?.details ?? '' },
      token: await getToken(),
    },
  );
}

/** The gadget was never given back: closes the loan, keeps the deposit, reports the borrower. */
export async function reportNotReturned(requestId: number, details: string) {
  return apiRequest<{ deposit_status: string; errors: Record<string, string> }>('/requests/not-returned.php', {
    method: 'POST',
    body: { request_id: requestId, details },
    token: await getToken(),
  });
}
