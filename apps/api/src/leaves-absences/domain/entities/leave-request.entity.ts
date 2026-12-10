import {
  ConflictDomainError,
  ForbiddenDomainError,
  ValidationDomainError,
} from '../../../shared/domain/domain.error';
import {
  DurationType,
  LeaveClassification,
  LeaveOrigin,
  LeaveStatus,
  PersonalReasonCategory,
} from '../value-objects/leave.vo';

export class LeaveAbsenceRequestEntity {
  constructor(
    public readonly id: string | null,
    public readonly employeeId: string,
    public readonly departmentId: string,
    public readonly classification: LeaveClassification,
    public readonly origin: LeaveOrigin,
    public status: LeaveStatus,
    public readonly startDate: Date,
    public readonly endDate: Date,
    public readonly durationType: DurationType,
    public readonly startTime: string | null,
    public readonly endTime: string | null,
    public readonly daysRequested: number,
    public readonly hoursRequested: number,
    public readonly reasonCategory: PersonalReasonCategory,
    public readonly reasonDetail: string,
    public readonly attachmentUrl: string | null,
    public readonly attachmentName: string | null,
    public readonly submittedAt: Date,
    public readonly createdById: string,
    public reviewedById: string | null = null,
    public reviewedAt: Date | null = null,
    public reviewComment: string | null = null,
    public responseMinutes: number | null = null,
    public voidedById: string | null = null,
    public voidedAt: Date | null = null,
    public voidReason: string | null = null,
    public readonly overrideReason: string | null = null,
    public employeeName?: string,
    public departmentName?: string,
  ) {}

  approve(reviewerUserId: string, reviewerEmployeeId: string | null, comment?: string): void {
    this.assertCanReview(reviewerEmployeeId);
    const now = new Date();
    this.status = 'APPROVED';
    this.reviewedById = reviewerUserId;
    this.reviewedAt = now;
    this.reviewComment = comment?.trim() || null;
    this.responseMinutes = computeResponseMinutes(this.submittedAt, now);
  }

  reject(reviewerUserId: string, reviewerEmployeeId: string | null, comment: string): void {
    this.assertCanReview(reviewerEmployeeId);
    if (!comment || comment.trim().length < 5) {
      throw new ValidationDomainError(
        'Debe ingresar una observación obligatoria (mínimo 5 caracteres) al rechazar una solicitud.',
      );
    }
    const now = new Date();
    this.status = 'REJECTED';
    this.reviewedById = reviewerUserId;
    this.reviewedAt = now;
    this.reviewComment = comment.trim();
    this.responseMinutes = computeResponseMinutes(this.submittedAt, now);
  }

  cancelByOwner(actorEmployeeId: string | null, isAdmin: boolean): void {
    if (!isAdmin && actorEmployeeId !== this.employeeId) {
      throw new ForbiddenDomainError('Solo el titular puede cancelar su solicitud.');
    }
    if (this.status !== 'PENDING') {
      throw new ConflictDomainError(
        'Únicamente se pueden cancelar solicitudes en estado PENDING.',
      );
    }
    this.status = 'CANCELLED';
  }

  voidByAdmin(adminUserId: string, reason: string): void {
    if (this.status === 'VOIDED') {
      throw new ConflictDomainError('El registro ya se encuentra anulado.');
    }
    if (!reason || reason.trim().length < 5) {
      throw new ValidationDomainError(
        'Debe indicar un motivo detallado para anular el permiso o ausencia.',
      );
    }
    this.status = 'VOIDED';
    this.voidedById = adminUserId;
    this.voidedAt = new Date();
    this.voidReason = reason.trim();
  }

  private assertCanReview(reviewerEmployeeId: string | null): void {
    if (this.status !== 'PENDING') {
      throw new ConflictDomainError(
        `Solo se pueden revisar solicitudes pendientes (estado actual: ${this.status}).`,
      );
    }
    if (reviewerEmployeeId && reviewerEmployeeId === this.employeeId) {
      throw new ForbiddenDomainError(
        'Un trabajador o responsable no puede aprobar ni rechazar sus propias solicitudes.',
      );
    }
  }
}

function computeResponseMinutes(submittedAt: Date, reviewedAt: Date): number {
  return Math.max(0, Math.round((reviewedAt.getTime() - submittedAt.getTime()) / 60000));
}
