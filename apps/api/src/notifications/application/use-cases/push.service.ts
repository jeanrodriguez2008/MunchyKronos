import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import webpush from 'web-push';
import { PrismaService } from '../../../shared/prisma/prisma.service';

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

@Injectable()
export class PushService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  getPublicKey(): string {
    return this.configService.get<string>('VAPID_PUBLIC_KEY') ?? '';
  }

  async subscribe(userId: string, input: PushSubscriptionInput): Promise<void> {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      update: { userId, p256dh: input.p256dh, auth: input.auth },
      create: {
        userId,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
      },
    });
  }

  async unsubscribe(userId: string, endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async sendToUser(userId: string, payload: { title: string; body: string }): Promise<void> {
    const subs = await this.prisma.pushSubscription.findMany({ where: { userId } });
    if (subs.length === 0) return;

    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY') ?? '';
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY') ?? '';
    if (!publicKey || !privateKey) return;

    webpush.setVapidDetails('mailto:webmaster@munchy.com', publicKey, privateKey);

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify(payload),
        );
      } catch (e) {
        const code = (e as { statusCode?: number })?.statusCode;
        // Suscripción expirada o inválida: limpiarla.
        if (code === 404 || code === 410) {
          await this.prisma.pushSubscription.deleteMany({
            where: { endpoint: sub.endpoint },
          });
        }
      }
    }
  }
}
