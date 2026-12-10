-- AlterTable: marcador de registro tardío (fuera del lapso de 48 horas)
ALTER TABLE "CompensatoryWorkRecord" ADD COLUMN "registeredLate" BOOLEAN NOT NULL DEFAULT false;
