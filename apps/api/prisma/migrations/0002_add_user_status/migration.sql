-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'BLOCKED');

-- AlterTable: estado de usuario + campos de recuperación de contraseña
ALTER TABLE "User" ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "User" ADD COLUMN "resetPasswordToken" TEXT;
ALTER TABLE "User" ADD COLUMN "resetPasswordExpiresAt" TIMESTAMP(3);

-- Migrar datos existentes: isActive=false -> BLOCKED
UPDATE "User" SET "status" = 'BLOCKED' WHERE "isActive" = false;

-- DropColumn
ALTER TABLE "User" DROP COLUMN "isActive";

-- CreateIndex (el índice de isActive se eliminó junto con la columna)
CREATE INDEX "User_role_status_idx" ON "User"("role", "status");
