import { Global, Module } from '@nestjs/common';
import { NotificationsService } from './application/use-cases/notifications.service';
import { PushService } from './application/use-cases/push.service';
import { NOTIFICATION_REPOSITORY_PORT } from './application/ports/notification-repository.port';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository';
import { NotificationsController } from './user-interface/http/notifications.controller';
import { PushController } from './user-interface/http/push.controller';

@Global()
@Module({
  controllers: [NotificationsController, PushController],
  providers: [
    NotificationsService,
    PushService,
    {
      provide: NOTIFICATION_REPOSITORY_PORT,
      useClass: PrismaNotificationRepository,
    },
  ],
  exports: [NotificationsService, PushService, NOTIFICATION_REPOSITORY_PORT],
})
export class NotificationsModule {}
