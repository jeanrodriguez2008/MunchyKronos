-- AlterTable: motivo de excepción del ADMIN al tope de 5 días hábiles
ALTER TABLE "LeaveAbsenceRequest" ADD COLUMN "overrideReason" TEXT;
