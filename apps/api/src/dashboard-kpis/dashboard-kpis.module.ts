import { Module } from '@nestjs/common';
import { KPI_QUERY_PORT } from './application/ports/kpi-query.port';
import { DashboardKpisService } from './application/use-cases/dashboard-kpis.service';
import { PrismaKpiQueryAdapter } from './infrastructure/prisma-kpi-query.adapter';
import { DashboardKpisController } from './user-interface/http/dashboard-kpis.controller';

@Module({
  controllers: [DashboardKpisController],
  providers: [
    DashboardKpisService,
    {
      provide: KPI_QUERY_PORT,
      useClass: PrismaKpiQueryAdapter,
    },
  ],
  exports: [DashboardKpisService],
})
export class DashboardKpisModule {}
