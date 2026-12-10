-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FIJO', 'CONTRATADO');

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN "employmentType" "EmploymentType" NOT NULL DEFAULT 'FIJO';
