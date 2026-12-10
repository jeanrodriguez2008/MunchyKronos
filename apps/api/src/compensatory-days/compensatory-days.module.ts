import { Module } from '@nestjs/common';
import { COMPENSATORY_REPOSITORY_PORT } from './application/ports/compensatory-repository.port';
import { CompensatoryDaysService } from './application/use-cases/compensatory-days.service';
import { PrismaCompensatoryRepository } from './infrastructure/prisma-compensatory.repository';
import { CompensatoryDaysController } from './user-interface/http/compensatory-days.controller';

@Module({
  controllers: [CompensatoryDaysController],
  providers: [
    CompensatoryDaysService,
    {
      provide: COMPENSATORY_REPOSITORY_PORT,
      useClass: PrismaCompensatoryRepository,
    },
  ],
  exports: [CompensatoryDaysService, COMPENSATORY_REPOSITORY_PORT],
})
export class CompensatoryDaysModule {}
