import {
  CreateNotificationInput,
  EmployeeUserRef,
  NotificationEntity,
} from '../../domain/notification.entity';

export const NOTIFICATION_REPOSITORY_PORT = Symbol('NOTIFICATION_REPOSITORY_PORT');

export interface ExpiredNotification {
  recipientId: string;
  title: string;
  body: string;
}

export interface NotificationRepositoryPort {
  listForUser(userId: string): Promise<NotificationEntity[]>;
  unreadCount(userId: string): Promise<number>;
  markAsRead(userId: string, id: string): Promise<void>;
  markAllAsRead(userId: string): Promise<void>;
  create(input: CreateNotificationInput): Promise<void>;
  createMany(inputs: CreateNotificationInput[]): Promise<void>;

  getDepartmentManagerUserIds(departmentId: string): Promise<string[]>;
  findEmployeeUser(employeeId: string): Promise<EmployeeUserRef | null>;
  sweepExpiredCompensatories(): Promise<ExpiredNotification[]>;
}
