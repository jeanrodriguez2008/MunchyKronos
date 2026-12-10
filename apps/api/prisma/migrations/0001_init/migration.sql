-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'AREA_MANAGER', 'EMPLOYEE');

-- CreateEnum
CREATE TYPE "WeekendDayType" AS ENUM ('SATURDAY', 'SUNDAY', 'HOLIDAY');

-- CreateEnum
CREATE TYPE "ShiftDuration" AS ENUM ('FULL_DAY', 'HALF_DAY');

-- CreateEnum
CREATE TYPE "CompensatoryRecordStatus" AS ENUM ('CERTIFIED', 'VOIDED');

-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('CREDIT_WEEKEND_WORK', 'DEBIT_LEAVE_USAGE', 'REVERSAL_VOID', 'EXPIRATION', 'ADMIN_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "LeaveClassification" AS ENUM ('COMPENSATORIO_DISFRUTADO', 'PERMISO_PERSONAL_REMUNERADO', 'PERMISO_PERSONAL_NO_REMUNERADO', 'AUSENCIA_INJUSTIFICADA', 'REPOSO_MEDICO');

-- CreateEnum
CREATE TYPE "LeaveOrigin" AS ENUM ('EMPLOYEE_REQUEST', 'MANAGER_UNPLANNED_ABSENCE', 'ADMIN_ENTRY');

-- CreateEnum
CREATE TYPE "LeaveStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'VOIDED');

-- CreateEnum
CREATE TYPE "DurationType" AS ENUM ('FULL_DAY', 'HALF_DAY', 'HOURLY');

-- CreateEnum
CREATE TYPE "PersonalReasonCategory" AS ENUM ('DISFRUTE_COMPENSATORIO', 'DILIGENCIA_BANCARIA', 'TRAMITE_LEGAL', 'CITA_MEDICA', 'ASUNTO_FAMILIAR', 'ESTUDIOS', 'INASISTENCIA_SIN_AVISO', 'REPOSO_MEDICO', 'OTRO');

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "defaultDailyHours" DECIMAL(4,2) NOT NULL DEFAULT 8.00,
    "highBalanceAlertThreshold" DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Position" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "departmentId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Position_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EMPLOYEE',
    "grantedPermissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "revokedPermissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "refreshTokenHash" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "employeeCode" TEXT NOT NULL,
    "nationalId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "hireDate" DATE NOT NULL,
    "dailyScheduledHours" DECIMAL(4,2) NOT NULL DEFAULT 8.00,
    "weeklyScheduledDays" INTEGER NOT NULL DEFAULT 5,
    "departmentId" TEXT NOT NULL,
    "positionId" TEXT NOT NULL,
    "userId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DepartmentManager" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DepartmentManager_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensatoryPolicy" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT,
    "expiryDays" INTEGER,
    "allowHalfDay" BOOLEAN NOT NULL DEFAULT true,
    "maxCarryOverDays" DECIMAL(5,2),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompensatoryPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlockedDate" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlockedDate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Holiday" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensatoryWorkRecord" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "workDate" DATE NOT NULL,
    "dayType" "WeekendDayType" NOT NULL,
    "shiftDuration" "ShiftDuration" NOT NULL,
    "daysGenerated" DECIMAL(4,2) NOT NULL,
    "daysRemaining" DECIMAL(4,2) NOT NULL,
    "hoursWorked" DECIMAL(4,2),
    "justification" TEXT NOT NULL,
    "status" "CompensatoryRecordStatus" NOT NULL DEFAULT 'CERTIFIED',
    "expiresAt" DATE,
    "certifiedById" TEXT NOT NULL,
    "certifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "voidedById" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompensatoryWorkRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensatoryBalance" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "totalEarned" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "totalUsed" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "totalExpired" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "totalVoided" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "availableBalance" DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompensatoryBalance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensatoryLedgerEntry" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "entryType" "LedgerEntryType" NOT NULL,
    "amount" DECIMAL(5,2) NOT NULL,
    "balanceAfter" DECIMAL(6,2) NOT NULL,
    "workRecordId" TEXT,
    "leaveRequestId" TEXT,
    "performedById" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompensatoryLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeaveAbsenceRequest" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "classification" "LeaveClassification" NOT NULL,
    "origin" "LeaveOrigin" NOT NULL DEFAULT 'EMPLOYEE_REQUEST',
    "status" "LeaveStatus" NOT NULL DEFAULT 'PENDING',
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "durationType" "DurationType" NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "daysRequested" DECIMAL(5,2) NOT NULL,
    "hoursRequested" DECIMAL(5,2) NOT NULL,
    "reasonCategory" "PersonalReasonCategory" NOT NULL,
    "reasonDetail" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewComment" TEXT,
    "responseMinutes" INTEGER,
    "voidedById" TEXT,
    "voidedAt" TIMESTAMP(3),
    "voidReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeaveAbsenceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompensatoryConsumption" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "leaveRequestId" TEXT NOT NULL,
    "workRecordId" TEXT NOT NULL,
    "amount" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompensatoryConsumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" "Role" NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "departmentId" TEXT,
    "reason" TEXT,
    "previousState" JSONB,
    "newState" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Department_name_key" ON "Department"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Position_code_key" ON "Position"("code");

-- CreateIndex
CREATE INDEX "Position_departmentId_idx" ON "Position"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_employeeCode_key" ON "Employee"("employeeCode");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_nationalId_key" ON "Employee"("nationalId");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_userId_key" ON "Employee"("userId");

-- CreateIndex
CREATE INDEX "Employee_departmentId_isActive_idx" ON "Employee"("departmentId", "isActive");

-- CreateIndex
CREATE INDEX "Employee_lastName_firstName_idx" ON "Employee"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "DepartmentManager_departmentId_idx" ON "DepartmentManager"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentManager_userId_departmentId_key" ON "DepartmentManager"("userId", "departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "CompensatoryPolicy_departmentId_key" ON "CompensatoryPolicy"("departmentId");

-- CreateIndex
CREATE INDEX "BlockedDate_departmentId_startDate_endDate_idx" ON "BlockedDate"("departmentId", "startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "Holiday_date_key" ON "Holiday"("date");

-- CreateIndex
CREATE INDEX "CompensatoryWorkRecord_employeeId_workDate_idx" ON "CompensatoryWorkRecord"("employeeId", "workDate");

-- CreateIndex
CREATE INDEX "CompensatoryWorkRecord_departmentId_workDate_status_idx" ON "CompensatoryWorkRecord"("departmentId", "workDate", "status");

-- CreateIndex
CREATE INDEX "CompensatoryWorkRecord_employeeId_status_expiresAt_idx" ON "CompensatoryWorkRecord"("employeeId", "status", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "CompensatoryBalance_employeeId_key" ON "CompensatoryBalance"("employeeId");

-- CreateIndex
CREATE INDEX "CompensatoryBalance_availableBalance_idx" ON "CompensatoryBalance"("availableBalance");

-- CreateIndex
CREATE INDEX "CompensatoryLedgerEntry_employeeId_createdAt_idx" ON "CompensatoryLedgerEntry"("employeeId", "createdAt");

-- CreateIndex
CREATE INDEX "CompensatoryLedgerEntry_entryType_createdAt_idx" ON "CompensatoryLedgerEntry"("entryType", "createdAt");

-- CreateIndex
CREATE INDEX "LeaveAbsenceRequest_departmentId_startDate_endDate_status_idx" ON "LeaveAbsenceRequest"("departmentId", "startDate", "endDate", "status");

-- CreateIndex
CREATE INDEX "LeaveAbsenceRequest_employeeId_status_startDate_idx" ON "LeaveAbsenceRequest"("employeeId", "status", "startDate");

-- CreateIndex
CREATE INDEX "LeaveAbsenceRequest_classification_status_startDate_idx" ON "LeaveAbsenceRequest"("classification", "status", "startDate");

-- CreateIndex
CREATE INDEX "LeaveAbsenceRequest_status_submittedAt_idx" ON "LeaveAbsenceRequest"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "CompensatoryConsumption_employeeId_createdAt_idx" ON "CompensatoryConsumption"("employeeId", "createdAt");

-- CreateIndex
CREATE INDEX "CompensatoryConsumption_workRecordId_idx" ON "CompensatoryConsumption"("workRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "CompensatoryConsumption_leaveRequestId_workRecordId_key" ON "CompensatoryConsumption"("leaveRequestId", "workRecordId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_departmentId_createdAt_idx" ON "AuditLog"("departmentId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Position" ADD CONSTRAINT "Position_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentManager" ADD CONSTRAINT "DepartmentManager_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentManager" ADD CONSTRAINT "DepartmentManager_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryPolicy" ADD CONSTRAINT "CompensatoryPolicy_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockedDate" ADD CONSTRAINT "BlockedDate_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BlockedDate" ADD CONSTRAINT "BlockedDate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryWorkRecord" ADD CONSTRAINT "CompensatoryWorkRecord_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryWorkRecord" ADD CONSTRAINT "CompensatoryWorkRecord_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryWorkRecord" ADD CONSTRAINT "CompensatoryWorkRecord_certifiedById_fkey" FOREIGN KEY ("certifiedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryWorkRecord" ADD CONSTRAINT "CompensatoryWorkRecord_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryBalance" ADD CONSTRAINT "CompensatoryBalance_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryLedgerEntry" ADD CONSTRAINT "CompensatoryLedgerEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryLedgerEntry" ADD CONSTRAINT "CompensatoryLedgerEntry_workRecordId_fkey" FOREIGN KEY ("workRecordId") REFERENCES "CompensatoryWorkRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryLedgerEntry" ADD CONSTRAINT "CompensatoryLedgerEntry_leaveRequestId_fkey" FOREIGN KEY ("leaveRequestId") REFERENCES "LeaveAbsenceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryLedgerEntry" ADD CONSTRAINT "CompensatoryLedgerEntry_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveAbsenceRequest" ADD CONSTRAINT "LeaveAbsenceRequest_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveAbsenceRequest" ADD CONSTRAINT "LeaveAbsenceRequest_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveAbsenceRequest" ADD CONSTRAINT "LeaveAbsenceRequest_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveAbsenceRequest" ADD CONSTRAINT "LeaveAbsenceRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeaveAbsenceRequest" ADD CONSTRAINT "LeaveAbsenceRequest_voidedById_fkey" FOREIGN KEY ("voidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryConsumption" ADD CONSTRAINT "CompensatoryConsumption_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryConsumption" ADD CONSTRAINT "CompensatoryConsumption_leaveRequestId_fkey" FOREIGN KEY ("leaveRequestId") REFERENCES "LeaveAbsenceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompensatoryConsumption" ADD CONSTRAINT "CompensatoryConsumption_workRecordId_fkey" FOREIGN KEY ("workRecordId") REFERENCES "CompensatoryWorkRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================
-- Índices únicos parciales (invariantes de dominio que Prisma
-- schema no puede expresar de forma declarativa)
-- ============================================================

-- Un único registro CERTIFIED por trabajador y fecha (los VOIDED son históricos y no bloquean re-certificación).
CREATE UNIQUE INDEX "CompensatoryWorkRecord_employeeId_workDate_certified_key"
  ON "CompensatoryWorkRecord"("employeeId", "workDate")
  WHERE "status" = 'CERTIFIED';

-- Una única política global (departmentId IS NULL) por planta/empresa.
CREATE UNIQUE INDEX "CompensatoryPolicy_single_global_key"
  ON "CompensatoryPolicy"("departmentId")
  WHERE "departmentId" IS NULL;

