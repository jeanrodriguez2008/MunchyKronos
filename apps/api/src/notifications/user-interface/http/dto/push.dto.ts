import { z } from 'zod';

export const subscribeSchema = z.object({
  endpoint: z.string().min(1),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
});
export type SubscribeDto = z.infer<typeof subscribeSchema>;

export const unsubscribeSchema = z.object({
  endpoint: z.string().min(1),
});
export type UnsubscribeDto = z.infer<typeof unsubscribeSchema>;
