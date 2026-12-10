import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'nomina.admin@munchy.com.ve';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMeMunchy2026!';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  // 1. Departamentos base de Alimentos Munchy, C.A.
  const departmentsData = [
    { code: 'NOM', name: 'Nómina y Talento Humano', defaultDailyHours: 8, highBalanceAlertThreshold: 5 },
    { code: 'PROD', name: 'Producción y Empaque', defaultDailyHours: 8, highBalanceAlertThreshold: 4 },
    { code: 'LOG', name: 'Logística y Despacho', defaultDailyHours: 8, highBalanceAlertThreshold: 5 },
    { code: 'MANT', name: 'Mantenimiento Industrial', defaultDailyHours: 8, highBalanceAlertThreshold: 4 },
    { code: 'TI', name: 'Tecnología e Información', defaultDailyHours: 8, highBalanceAlertThreshold: 5 },
  ];

  for (const dept of departmentsData) {
    await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name },
      create: dept,
    });
  }

  const nomDept = await prisma.department.findUniqueOrThrow({ where: { code: 'NOM' } });

  // 2. Cargos base
  const positionsData = [
    { code: 'COORD-NOM', name: 'Coordinador de Nómina', departmentId: nomDept.id },
    { code: 'SUP-AREA', name: 'Supervisor de Área', departmentId: null },
    { code: 'OP-PLANTA', name: 'Operador de Planta', departmentId: null },
    { code: 'ANL-ADM', name: 'Analista Administrativo', departmentId: null },
  ];

  for (const pos of positionsData) {
    await prisma.position.upsert({
      where: { code: pos.code },
      update: { name: pos.name },
      create: pos,
    });
  }

  const adminPosition = await prisma.position.findUniqueOrThrow({ where: { code: 'COORD-NOM' } });

  // 3. Usuario Administrador inicial + ficha de empleado
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
      status: 'ACTIVE',
    },
  });

  // 3.1 Webmaster (gestión de usuarios) — oculto del listado de gestión
  const webmasterEmail = process.env.WEBMASTER_EMAIL ?? 'webmaster@munchy.com';
  const webmasterPassword = process.env.SEED_WEBMASTER_PASSWORD ?? 'Webmaster2026*';
  const webmasterHash = await bcrypt.hash(webmasterPassword, 12);

  await prisma.user.upsert({
    where: { email: webmasterEmail },
    update: {},
    create: {
      email: webmasterEmail,
      passwordHash: webmasterHash,
      role: Role.ADMIN,
      status: 'ACTIVE',
    },
  });

  await prisma.employee.upsert({
    where: { employeeCode: 'MK-0001' },
    update: {},
    create: {
      employeeCode: 'MK-0001',
      nationalId: 'V-10000001',
      firstName: 'Administrador',
      lastName: 'Nómina',
      hireDate: new Date('2020-01-15'),
      departmentId: nomDept.id,
      positionId: adminPosition.id,
      userId: adminUser.id,
      compensatoryBalance: {
        create: {},
      },
    },
  });

  // 4. Política global de compensatorios por defecto
  const existingGlobalPolicy = await prisma.compensatoryPolicy.findFirst({
    where: { departmentId: null },
  });

  if (!existingGlobalPolicy) {
    await prisma.compensatoryPolicy.create({
      data: {
        departmentId: null,
        expiryDays: 90,
        allowHalfDay: true,
        maxCarryOverDays: 10,
      },
    });
  }

  // 5. Feriados oficiales base (2026)
  const holidays2026 = [
    { date: '2026-01-01', name: 'Año Nuevo' },
    { date: '2026-02-16', name: 'Lunes de Carnaval' },
    { date: '2026-02-17', name: 'Martes de Carnaval' },
    { date: '2026-04-02', name: 'Jueves Santo' },
    { date: '2026-04-03', name: 'Viernes Santo' },
    { date: '2026-04-19', name: 'Declaración de la Independencia' },
    { date: '2026-05-01', name: 'Día del Trabajador' },
    { date: '2026-06-24', name: 'Batalla de Carabobo' },
    { date: '2026-07-05', name: 'Día de la Independencia' },
    { date: '2026-07-24', name: 'Natalicio del Libertador' },
    { date: '2026-10-12', name: 'Día de la Resistencia Indígena' },
    { date: '2026-12-24', name: 'Víspera de Navidad' },
    { date: '2026-12-25', name: 'Navidad' },
    { date: '2026-12-31', name: 'Fin de Año' },
  ];

  for (const h of holidays2026) {
    await prisma.holiday.upsert({
      where: { date: new Date(h.date) },
      update: { name: h.name },
      create: { date: new Date(h.date), name: h.name },
    });
  }

  console.log('Seed de MunchyKronos ejecutado correctamente.');
}

main()
  .catch((e) => {
    console.error('Error en seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
