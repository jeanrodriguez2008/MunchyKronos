import { LeaveAbsenceRequest } from '@prisma/client';
import { LeaveAbsenceRequestEntity } from '../../domain/entities/leave-request.entity';
import {
  DurationType,
  LeaveClassification,
  LeaveOrigin,
  LeaveStatus,
  PersonalReasonCategory,
} from '../../domain/value-objects/leave.vo';

export class LeaveMapper {
  static toDomain(
    row: LeaveAbsenceRequest & {
      employee?: { firstName: string; lastName: string };
      department?: { name: string };
    },
  ): LeaveAbsenceRequestEntity {
    return new LeaveAbsenceRequestEntity(
      row.id,
      row.employeeId,
      row.departmentId,
      row.classification as LeaveClassification,
      row.origin as LeaveOrigin,
      row.status as LeaveStatus,
      row.startDate,
      row.endDate,
      row.durationType as DurationType,
      row.startTime,
      row.endTime,
      Number(row.daysRequested),
      Number(row.hoursRequested),
      row.reasonCategory as PersonalReasonCategory,
      row.reasonDetail,
      row.attachmentUrl,
      row.attachmentName,
      row.submittedAt,
      row.createdById,
      row.reviewedById,
      row.reviewedAt,
      row.reviewComment,
      row.responseMinutes,
      row.voidedById,
      row.voidedAt,
      row.voidReason,
      row.overrideReason,
      row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : undefined,
      row.department?.name,
    );
  }
}
