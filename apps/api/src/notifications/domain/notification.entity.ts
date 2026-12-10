import { NotificationType } from '@prisma/client';

export interface NotificationEntity {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface CreateNotificationInput {
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType?: string | null;
  entityId?: string | null;
}

export interface EmployeeUserRef {
  userId: string;
  fullName: string;
}
