-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('M', 'F');
CREATE TYPE "PayrollType" AS ENUM ('CONFIDENCIAL', 'MENSUAL', 'SEMANAL');

-- CreateTable
CREATE TABLE "Location" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Location_code_key" ON "Location"("code");
CREATE UNIQUE INDEX "Location_name_key" ON "Location"("name");

-- AlterTable
ALTER TABLE "Employee"
ADD COLUMN "gender" "Gender",
ADD COLUMN "payrollType" "PayrollType",
ADD COLUMN "locationId" TEXT;

-- CreateIndex
CREATE INDEX "Employee_locationId_idx" ON "Employee"("locationId");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location"("id") ON DELETE SET NULL ON UPDATE CASCADE;
