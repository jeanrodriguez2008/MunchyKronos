-- AlterTable: campos de pregunta de seguridad (recuperación de contraseña)
ALTER TABLE "User" ADD COLUMN "securityQuestion" TEXT;
ALTER TABLE "User" ADD COLUMN "securityAnswerHash" TEXT;

-- DropTable: eliminar bitácora de auditoría (índices y FKs se eliminan con la tabla)
DROP TABLE "AuditLog";
