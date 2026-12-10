import { UserRole } from '../security/permissions.constants';

export const AUDIT_LOGGER_PORT = Symbol('AUDIT_LOGGER_PORT');

export interface AuditLogInput {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  departmentId?: string | null;
  reason?: string | null;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

export interface AuditLoggerPort {
  record(entry: AuditLogInput): Promise<void>;
}
