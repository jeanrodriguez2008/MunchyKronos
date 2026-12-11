import { Injectable } from '@nestjs/common';
import {
  CompensatoryRecordStatus,
  LeaveClassification,
  LeaveStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../shared/prisma/prisma.service';
import {
  AnniversaryItem,
  CompensatoryLiabilityDeptKpi,
  DashboardKpiSummary,
  DepartmentAbsenteeismKpi,
  DepartmentSlaItem,
  GenderDemographics,
  KpiFilter,
  KpiQueryPort,
  PayrollAlertRow,
  PayrollExportRow,
  ReasonDistributionItem,
  RuleViolationDeptItem,
  TrendBucketItem,
  WeekdayIncidenceItem,
} from '../application/ports/kpi-query.port';

const WEEKDAY_LABELS: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
};

@Injectable()
export class PrismaKpiQueryAdapter implements KpiQueryPort {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary(filter: KpiFilter): Promise<DashboardKpiSummary> {
    const deptWhere: Prisma.DepartmentWhereInput = {
      isActive: true,
      ...(filter.departmentIds
        ? { id: { in: filter.departmentIds } }
        : filter.departmentId
          ? { id: filter.departmentId }
          : {}),
    };

    // Si se filtra por sede, resolver los IDs de trabajadores de esa sede.
    const locationEmployeeIds = filter.locationId
      ? (
          await this.prisma.employee.findMany({
            where: { locationId: filter.locationId },
            select: { id: true },
          })
        ).map((e) => e.id)
      : undefined;

    const [departments, employees, holidays, leaves, compRecords] = await Promise.all([
      this.prisma.department.findMany({
        where: deptWhere,
        orderBy: { name: 'asc' },
      }),
      this.prisma.employee.findMany({
        where: {
          isActive: true,
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(filter.locationId ? { locationId: filter.locationId } : {}),
        },
        include: {
          compensatoryBalance: { select: { availableBalance: true } },
          location: { select: { name: true } },
        },
      }),
      this.prisma.holiday.findMany({
        where: {
          isActive: true,
          date: { gte: filter.from, lte: filter.to },
        },
        select: { date: true },
      }),
      this.prisma.leaveAbsenceRequest.findMany({
        where: {
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
          ...(filter.classification
            ? { classification: filter.classification as LeaveClassification }
            : {}),
          startDate: { lte: filter.to },
          endDate: { gte: filter.from },
          status: { in: [LeaveStatus.APPROVED, LeaveStatus.PENDING, LeaveStatus.REJECTED] },
        },
      }),
      this.prisma.compensatoryWorkRecord.findMany({
        where: {
          status: CompensatoryRecordStatus.CERTIFIED,
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
          workDate: { gte: filter.from, lte: filter.to },
        },
      }),
    ]);

    // Registros vencidos (>5 días hábiles sin disfrutar) — estado actual, y
    // registros fuera de 48h (registeredLate) — acumulado histórico.
    // Se ejecutan en paralelo para no sumar latencias.
    const overdueSince = subtractBusinessDays(new Date(), 5);
    const [overdueRecords, lateRecords] = await Promise.all([
      this.prisma.compensatoryWorkRecord.groupBy({
        by: ['departmentId', 'employeeId'],
        where: {
          status: CompensatoryRecordStatus.CERTIFIED,
          daysRemaining: { gt: 0 },
          workDate: { lt: overdueSince },
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
        },
      }),
      this.prisma.compensatoryWorkRecord.groupBy({
        by: ['departmentId'],
        where: {
          status: CompensatoryRecordStatus.CERTIFIED,
          registeredLate: true,
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
        },
        _count: { _all: true },
      }),
    ]);

    // Incumplimientos: registros fuera de 48h (registeredLate) y vencidos >5 días.
    const lateByDept = new Map<string, number>();
    for (const r of lateRecords) {
      lateByDept.set(r.departmentId, r._count._all);
    }
    const overdueByDept = new Map<string, Set<string>>();
    for (const r of overdueRecords) {
      if (!overdueByDept.has(r.departmentId)) overdueByDept.set(r.departmentId, new Set());
      overdueByDept.get(r.departmentId)!.add(r.employeeId);
    }
    const ruleViolationsByDept: RuleViolationDeptItem[] = departments.map((d) => {
      const late48hCount = lateByDept.get(d.id) ?? 0;
      const overdue5dCount = overdueByDept.get(d.id)?.size ?? 0;
      return {
        departmentId: d.id,
        departmentName: d.name,
        late48hCount,
        overdue5dCount,
        total: late48hCount + overdue5dCount,
      };
    });
    const ruleViolationsTop5 = ruleViolationsByDept
      .filter((d) => d.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const holidayIsoSet = new Set(holidays.map((h) => h.date.toISOString().slice(0, 10)));
    const businessDaysInRange = countBusinessDays(filter.from, filter.to, holidayIsoSet);

    const employeesByDept = new Map<string, typeof employees>();
    const employeeMap = new Map<string, (typeof employees)[number]>();
    for (const emp of employees) {
      employeeMap.set(emp.id, emp);
      const list = employeesByDept.get(emp.departmentId) ?? [];
      list.push(emp);
      employeesByDept.set(emp.departmentId, list);
    }

    const approvedLeaves = leaves.filter((l) => l.status === LeaveStatus.APPROVED);

    // Índices por departamento/trabajador: evita recorrer los arreglos
    // completos dentro de cada iteración (O(n·m) → O(n)).
    const leavesByDept = new Map<string, typeof leaves>();
    const approvedByEmployee = new Map<string, typeof approvedLeaves>();
    for (const l of leaves) {
      const list = leavesByDept.get(l.departmentId) ?? [];
      list.push(l);
      leavesByDept.set(l.departmentId, list);
      if (l.status === LeaveStatus.APPROVED) {
        const empList = approvedByEmployee.get(l.employeeId) ?? [];
        empList.push(l);
        approvedByEmployee.set(l.employeeId, empList);
      }
    }
    const compRecordsByDept = new Map<string, typeof compRecords>();
    for (const c of compRecords) {
      const list = compRecordsByDept.get(c.departmentId) ?? [];
      list.push(c);
      compRecordsByDept.set(c.departmentId, list);
    }

    // 1. Ausentismo por departamento
    const deptAbsenteeism: DepartmentAbsenteeismKpi[] = departments.map((dept) => {
      const deptEmployees = employeesByDept.get(dept.id) ?? [];
      const scheduledDays = roundTwo(
        deptEmployees.reduce(
          (acc, emp) => acc + businessDaysInRange * (emp.weeklyScheduledDays / 5),
          0,
        ),
      );
      const scheduledHours = roundTwo(
        deptEmployees.reduce(
          (acc, emp) => acc + businessDaysInRange * Number(emp.dailyScheduledHours),
          0,
        ),
      );

      const deptApproved = (leavesByDept.get(dept.id) ?? []).filter(
        (l) => l.status === LeaveStatus.APPROVED,
      );
      let personalLeaveDays = 0;
      let otherAbsenceDays = 0;
      let compensatoryEnjoyedDays = 0;
      let absenceHours = 0;

      for (const l of deptApproved) {
        const d = Number(l.daysRequested);
        const h = Number(l.hoursRequested);
        if (l.classification === LeaveClassification.COMPENSATORIO_DISFRUTADO) {
          compensatoryEnjoyedDays += d;
        } else if (
          l.classification === LeaveClassification.PERMISO_PERSONAL_REMUNERADO ||
          l.classification === LeaveClassification.PERMISO_PERSONAL_NO_REMUNERADO
        ) {
          personalLeaveDays += d;
          absenceHours += h;
        } else {
          otherAbsenceDays += d;
          absenceHours += h;
        }
      }

      const absenceDays = roundTwo(personalLeaveDays + otherAbsenceDays);
      const absenteeismRatePct =
        scheduledDays > 0 ? roundTwo((absenceDays / scheduledDays) * 100) : 0;
      const personalLeaveSharePct =
        absenceDays > 0 ? roundTwo((personalLeaveDays / absenceDays) * 100) : 0;

      return {
        departmentId: dept.id,
        departmentCode: dept.code,
        departmentName: dept.name,
        activeEmployees: deptEmployees.length,
        scheduledDays,
        scheduledHours,
        absenceDays,
        absenceHours: roundTwo(absenceHours),
        personalLeaveDays: roundTwo(personalLeaveDays),
        otherAbsenceDays: roundTwo(otherAbsenceDays),
        compensatoryEnjoyedDays: roundTwo(compensatoryEnjoyedDays),
        absenteeismRatePct,
        personalLeaveSharePct,
      };
    });

    const totalScheduledDays = roundTwo(
      deptAbsenteeism.reduce((s, d) => s + d.scheduledDays, 0),
    );
    const totalAbsenceDays = roundTwo(
      deptAbsenteeism.reduce((s, d) => s + d.absenceDays, 0),
    );
    const totalPersonalLeaveDays = roundTwo(
      deptAbsenteeism.reduce((s, d) => s + d.personalLeaveDays, 0),
    );
    const totalOtherAbsenceDays = roundTwo(
      deptAbsenteeism.reduce((s, d) => s + d.otherAbsenceDays, 0),
    );
    const totalCompEnjoyed = roundTwo(
      deptAbsenteeism.reduce((s, d) => s + d.compensatoryEnjoyedDays, 0),
    );

    // 2. Pasivo laboral de compensatorios por departamento
    const compByDept: CompensatoryLiabilityDeptKpi[] = departments.map((dept) => {
      const deptEmployees = employeesByDept.get(dept.id) ?? [];
      const threshold = Number(dept.highBalanceAlertThreshold);
      const generatedDays = roundTwo(
        (compRecordsByDept.get(dept.id) ?? []).reduce(
          (s, c) => s + Number(c.daysGenerated),
          0,
        ),
      );
      const enjoyedDays = roundTwo(
        (leavesByDept.get(dept.id) ?? [])
          .filter(
            (l) =>
              l.status === LeaveStatus.APPROVED &&
              l.classification === LeaveClassification.COMPENSATORIO_DISFRUTADO,
          )
          .reduce((s, l) => s + Number(l.daysRequested), 0),
      );
      const pendingBalanceDays = roundTwo(
        deptEmployees.reduce(
          (s, e) => s + Number(e.compensatoryBalance?.availableBalance ?? 0),
          0,
        ),
      );
      const employeesAboveThreshold = deptEmployees.filter(
        (e) => Number(e.compensatoryBalance?.availableBalance ?? 0) >= threshold,
      ).length;

      return {
        departmentId: dept.id,
        departmentName: dept.name,
        generatedDays,
        enjoyedDays,
        pendingBalanceDays,
        highAlertThresholdPerEmployee: threshold,
        employeesAboveThreshold,
        isHighAccumulationAlert: employeesAboveThreshold > 0,
      };
    });

    // 3. Top motivos, tendencia mensual y distribución por día de la semana (Lun-Vie)
    const reasonMap = new Map<string, { count: number; totalDays: number }>();
    const trendMap = new Map<string, TrendBucketItem>();
    const weekdayMap = new Map<number, { count: number; totalDays: number }>(
      [1, 2, 3, 4, 5].map((d) => [d, { count: 0, totalDays: 0 }]),
    );

    for (const l of approvedLeaves) {
      const days = Number(l.daysRequested);
      const rEntry = reasonMap.get(l.reasonCategory) ?? { count: 0, totalDays: 0 };
      rEntry.count += 1;
      rEntry.totalDays = roundTwo(rEntry.totalDays + days);
      reasonMap.set(l.reasonCategory, rEntry);

      const monthKey = l.startDate.toISOString().slice(0, 7);
      const tEntry = trendMap.get(monthKey) ?? {
        period: monthKey,
        personalLeavesDays: 0,
        otherAbsencesDays: 0,
        compensatoryUsedDays: 0,
        totalRequests: 0,
      };
      tEntry.totalRequests += 1;
      if (l.classification === LeaveClassification.COMPENSATORIO_DISFRUTADO) {
        tEntry.compensatoryUsedDays = roundTwo(tEntry.compensatoryUsedDays + days);
      } else if (
        l.classification === LeaveClassification.PERMISO_PERSONAL_REMUNERADO ||
        l.classification === LeaveClassification.PERMISO_PERSONAL_NO_REMUNERADO
      ) {
        tEntry.personalLeavesDays = roundTwo(tEntry.personalLeavesDays + days);
      } else {
        tEntry.otherAbsencesDays = roundTwo(tEntry.otherAbsencesDays + days);
      }
      trendMap.set(monthKey, tEntry);

      const weekday = l.startDate.getUTCDay();
      if (weekday >= 1 && weekday <= 5) {
        const wEntry = weekdayMap.get(weekday)!;
        wEntry.count += 1;
        wEntry.totalDays = roundTwo(wEntry.totalDays + days);
      }
    }

    const topReasons: ReasonDistributionItem[] = Array.from(reasonMap.entries())
      .map(([reasonCategory, v]) => ({
        reasonCategory,
        count: v.count,
        totalDays: v.totalDays,
      }))
      .sort((a, b) => b.totalDays - a.totalDays || b.count - a.count);

    const monthlyTrend = Array.from(trendMap.values()).sort((a, b) =>
      a.period.localeCompare(b.period),
    );

    const weekdayIncidence: WeekdayIncidenceItem[] = [1, 2, 3, 4, 5].map((day) => ({
      weekdayIndex: day,
      weekdayLabel: WEEKDAY_LABELS[day],
      count: weekdayMap.get(day)?.count ?? 0,
      totalDays: weekdayMap.get(day)?.totalDays ?? 0,
    }));

    // 4. SLA de aprobación
    const slaByDept: DepartmentSlaItem[] = departments.map((dept) => {
      const deptLeaves = leavesByDept.get(dept.id) ?? [];
      const reviewed = deptLeaves.filter(
        (l) =>
          (l.status === LeaveStatus.APPROVED || l.status === LeaveStatus.REJECTED) &&
          l.responseMinutes !== null,
      );
      const pendingCount = deptLeaves.filter((l) => l.status === LeaveStatus.PENDING).length;
      const avgMin =
        reviewed.length > 0
          ? Math.round(
              reviewed.reduce((s, r) => s + (r.responseMinutes ?? 0), 0) / reviewed.length,
            )
          : 0;

      return {
        departmentId: dept.id,
        departmentName: dept.name,
        reviewedCount: reviewed.length,
        pendingCount,
        avgResponseMinutes: avgMin,
        avgResponseHours: roundTwo(avgMin / 60),
      };
    });

    const allReviewed = leaves.filter(
      (l) =>
        (l.status === LeaveStatus.APPROVED || l.status === LeaveStatus.REJECTED) &&
        l.responseMinutes !== null,
    );
    const globalAvgMinutes =
      allReviewed.length > 0
        ? Math.round(
            allReviewed.reduce((s, r) => s + (r.responseMinutes ?? 0), 0) /
              allReviewed.length,
          )
        : 0;

    // 5. Alertas de nómina (reincidencia o saldo alto)
    const deptNameMap = new Map(departments.map((d) => [d.id, d]));
    const payrollAlerts: PayrollAlertRow[] = [];

    for (const emp of employees) {
      const dept = deptNameMap.get(emp.departmentId);
      const threshold = Number(dept?.highBalanceAlertThreshold ?? 5);
      const balance = Number(emp.compensatoryBalance?.availableBalance ?? 0);
      const empApproved = approvedByEmployee.get(emp.id) ?? [];
      const personalCount = empApproved.filter(
        (l) =>
          l.classification === LeaveClassification.PERMISO_PERSONAL_REMUNERADO ||
          l.classification === LeaveClassification.PERMISO_PERSONAL_NO_REMUNERADO,
      ).length;
      const unjustifiedCount = empApproved.filter(
        (l) => l.classification === LeaveClassification.AUSENCIA_INJUSTIFICADA,
      ).length;

      const reasons: string[] = [];
      if (personalCount >= 2) {
        reasons.push(`Reincidencia en permisos personales (${personalCount} en el período)`);
      }
      if (unjustifiedCount >= 1) {
        reasons.push(`Registra ${unjustifiedCount} ausencia(s) injustificada(s)`);
      }
      if (balance >= threshold) {
        reasons.push(`Saldo compensatorio acumulado alto (${balance} días)`);
      }

      if (reasons.length > 0) {
        payrollAlerts.push({
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          fullName: `${emp.firstName} ${emp.lastName}`,
          departmentName: dept?.name ?? '',
          personalLeaveCountInRange: personalCount,
          unjustifiedAbsencesInRange: unjustifiedCount,
          availableCompensatoryBalance: balance,
          alertReasons: reasons,
        });
      }
    }

    // 6. Diversidad por sexo
    const maleCount = employees.filter((e) => e.gender === 'M').length;
    const femaleCount = employees.filter((e) => e.gender === 'F').length;
    const demographics: GenderDemographics = {
      male: maleCount,
      female: femaleCount,
      total: employees.length,
      femalePct: employees.length > 0 ? roundTwo((femaleCount / employees.length) * 100) : 0,
    };

    // 7. Aniversarios laborales (hitos de 5 en 5 años, en el mes actual)
    const now = new Date();
    const currentMonth = now.getUTCMonth();
    const currentYear = now.getUTCFullYear();
    const anniversaries: AnniversaryItem[] = [];
    for (const emp of employees) {
      const years = currentYear - emp.hireDate.getUTCFullYear();
      if (years < 5 || years % 5 !== 0) continue;
      if (emp.hireDate.getUTCMonth() !== currentMonth) continue;
      const dept = deptNameMap.get(emp.departmentId);
      anniversaries.push({
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        fullName: `${emp.firstName} ${emp.lastName}`,
        departmentName: dept?.name ?? '',
        locationName: emp.location?.name ?? null,
        years,
      });
    }
    anniversaries.sort((a, b) => b.years - a.years);

    return {
      range: {
        from: filter.from.toISOString().slice(0, 10),
        to: filter.to.toISOString().slice(0, 10),
      },
      absenteeism: {
        globalRatePct:
          totalScheduledDays > 0
            ? roundTwo((totalAbsenceDays / totalScheduledDays) * 100)
            : 0,
        totalScheduledDays,
        totalAbsenceDays,
        personalLeaveDays: totalPersonalLeaveDays,
        otherAbsenceDays: totalOtherAbsenceDays,
        compensatoryEnjoyedDays: totalCompEnjoyed,
        byDepartment: deptAbsenteeism,
      },
      compensatoryLiability: {
        totalGeneratedDays: roundTwo(compByDept.reduce((s, d) => s + d.generatedDays, 0)),
        totalEnjoyedDays: roundTwo(compByDept.reduce((s, d) => s + d.enjoyedDays, 0)),
        totalPendingBalanceDays: roundTwo(
          compByDept.reduce((s, d) => s + d.pendingBalanceDays, 0),
        ),
        byDepartment: compByDept,
      },
      trendsAndReasons: {
        topReasons,
        monthlyTrend,
        weekdayIncidence,
      },
      approvalSla: {
        globalAvgMinutes,
        globalAvgHours: roundTwo(globalAvgMinutes / 60),
        totalPendingRequests: leaves.filter((l) => l.status === LeaveStatus.PENDING).length,
        byDepartment: slaByDept,
      },
      payrollAlerts,
      ruleViolations: {
        byDepartment: ruleViolationsByDept,
        top5: ruleViolationsTop5,
      },
      demographics,
      anniversaries,
    };
  }

  async getPayrollExportRows(filter: KpiFilter): Promise<PayrollExportRow[]> {
    const locationEmployeeIds = filter.locationId
      ? (
          await this.prisma.employee.findMany({
            where: { locationId: filter.locationId },
            select: { id: true },
          })
        ).map((e) => e.id)
      : undefined;

    const employees = await this.prisma.employee.findMany({
      where: {
        isActive: true,
        ...(filter.departmentIds
          ? { departmentId: { in: filter.departmentIds } }
          : filter.departmentId
            ? { departmentId: filter.departmentId }
            : {}),
        ...(filter.locationId ? { locationId: filter.locationId } : {}),
      },
      include: {
        department: { select: { name: true } },
        position: { select: { name: true } },
        location: { select: { name: true } },
        compensatoryBalance: { select: { availableBalance: true } },
      },
      orderBy: [{ department: { name: 'asc' } }, { lastName: 'asc' }],
    });

    const [leaves, compWorks] = await Promise.all([
      this.prisma.leaveAbsenceRequest.findMany({
        where: {
          status: LeaveStatus.APPROVED,
          startDate: { lte: filter.to },
          endDate: { gte: filter.from },
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
        },
      }),
      this.prisma.compensatoryWorkRecord.findMany({
        where: {
          status: CompensatoryRecordStatus.CERTIFIED,
          workDate: { gte: filter.from, lte: filter.to },
          ...(filter.departmentIds
            ? { departmentId: { in: filter.departmentIds } }
            : filter.departmentId
              ? { departmentId: filter.departmentId }
              : {}),
          ...(locationEmployeeIds ? { employeeId: { in: locationEmployeeIds } } : {}),
        },
      }),
    ]);

    return employees.map((emp) => {
      const empLeaves = leaves.filter((l) => l.employeeId === emp.id);
      const empComp = compWorks.filter((c) => c.employeeId === emp.id);

      const sumByClass = (c: LeaveClassification) =>
        roundTwo(
          empLeaves
            .filter((l) => l.classification === c)
            .reduce((s, l) => s + Number(l.daysRequested), 0),
        );

      const personalPaidDays = sumByClass(LeaveClassification.PERMISO_PERSONAL_REMUNERADO);
      const personalUnpaidDays = sumByClass(
        LeaveClassification.PERMISO_PERSONAL_NO_REMUNERADO,
      );
      const unjustifiedAbsenceDays = sumByClass(LeaveClassification.AUSENCIA_INJUSTIFICADA);
      const medicalLeaveDays = sumByClass(LeaveClassification.REPOSO_MEDICO);

      return {
        employeeCode: emp.employeeCode,
        nationalId: emp.nationalId,
        fullName: `${emp.firstName} ${emp.lastName}`,
        locationName: emp.location?.name ?? '',
        departmentName: emp.department.name,
        positionName: emp.position.name,
        gender: emp.gender,
        payrollType: emp.payrollType,
        yearsOfService: completedYears(emp.hireDate, new Date()),
        compensatoryAvailableBalance: Number(
          emp.compensatoryBalance?.availableBalance ?? 0,
        ),
        compensatoryEarnedInPeriod: roundTwo(
          empComp.reduce((s, c) => s + Number(c.daysGenerated), 0),
        ),
        compensatoryEnjoyedDays: sumByClass(LeaveClassification.COMPENSATORIO_DISFRUTADO),
        personalPaidDays,
        personalUnpaidDays,
        unjustifiedAbsenceDays,
        medicalLeaveDays,
        totalAbsenceDays: roundTwo(
          personalPaidDays + personalUnpaidDays + unjustifiedAbsenceDays + medicalLeaveDays,
        ),
      };
    });
  }
}

function countBusinessDays(from: Date, to: Date, holidayIsos: Set<string>): number {
  let count = 0;
  const cursor = new Date(from.getTime());
  while (cursor.getTime() <= to.getTime()) {
    const dow = cursor.getUTCDay();
    const iso = cursor.toISOString().slice(0, 10);
    if (dow !== 0 && dow !== 6 && !holidayIsos.has(iso)) {
      count += 1;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

function subtractBusinessDays(date: Date, n: number): Date {
  const d = new Date(date);
  let count = 0;
  while (count < n) {
    d.setUTCDate(d.getUTCDate() - 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return d;
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

function completedYears(hire: Date, now: Date): number {
  let years = now.getUTCFullYear() - hire.getUTCFullYear();
  const m = now.getUTCMonth() - hire.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < hire.getUTCDate())) {
    years -= 1;
  }
  return years < 0 ? 0 : years;
}
