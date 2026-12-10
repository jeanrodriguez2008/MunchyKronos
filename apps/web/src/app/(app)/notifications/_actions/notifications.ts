'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, getApiErrorMessage } from '@/lib/api';

export async function getUnreadCountAction(): Promise<number> {
  try {
    const data = await apiFetch<{ count: number }>('/api/v1/notifications/unread-count');
    return data.count ?? 0;
  } catch {
    return 0;
  }
}

export async function getVapidPublicKeyAction(): Promise<string> {
  try {
    const data = await apiFetch<{ publicKey: string }>('/api/v1/push/public-key');
    return data.publicKey ?? '';
  } catch {
    return '';
  }
}

export async function subscribePushAction(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<{ error?: string }> {
  try {
    await apiFetch('/api/v1/push/subscribe', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return {};
  } catch (e) {
    return { error: getApiErrorMessage(e) };
  }
}

export async function unsubscribePushAction(endpoint: string): Promise<void> {
  try {
    await apiFetch('/api/v1/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    });
  } catch {
    // ignorar
  }
}

export async function markNotificationReadAction(id: string): Promise<void> {
  try {
    await apiFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH' });
  } catch {
    // ignorar
  }
  revalidatePath('/notifications');
}

export async function markAllNotificationsReadAction(): Promise<void> {
  try {
    await apiFetch('/api/v1/notifications/read-all', { method: 'PATCH' });
  } catch {
    // ignorar
  }
  revalidatePath('/notifications');
}
