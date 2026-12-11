-- Índices de rendimiento para consultas frecuentes de KPIs y filtros por sede.

CREATE INDEX IF NOT EXISTS "Employee_locationId_isActive_idx"
  ON "Employee" ("locationId", "isActive");

CREATE INDEX IF NOT EXISTS "CompensatoryWorkRecord_status_registeredLate_idx"
  ON "CompensatoryWorkRecord" ("status", "registeredLate");
