import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { notificationSchema, type NotificationItem } from '../_schemas/notifications';

export async function listNotifications(): Promise<NotificationItem[]> {
  const data = await apiFetch<unknown>('/api/v1/notifications');
  return z.array(notificationSchema).parse(data);
}

export async function getUnreadCount(): Promise<number> {
  const data = await apiFetch<{ count: number }>('/api/v1/notifications/unread-count');
  return data.count;
}

export async function getVapidPublicKey(): Promise<string> {
  const data = await apiFetch<{ publicKey: string }>('/api/v1/push/public-key');
  return data.publicKey;
}
