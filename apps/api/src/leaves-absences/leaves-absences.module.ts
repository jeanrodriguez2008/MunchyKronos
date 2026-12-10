import { Module } from '@nestjs/common';
import { LEAVE_REPOSITORY_PORT } from './application/ports/leave-repository.port';
import { LeavesAbsencesService } from './application/use-cases/leaves-absences.service';
import { PrismaLeaveRepository } from './infrastructure/prisma-leave.repository';
import { LeavesAbsencesController } from './user-interface/http/leaves-absences.controller';

@Module({
  controllers: [LeavesAbsencesController],
  providers: [
    LeavesAbsencesService,
    {
      provide: LEAVE_REPOSITORY_PORT,
      useClass: PrismaLeaveRepository,
    },
  ],
  exports: [LeavesAbsencesService, LEAVE_REPOSITORY_PORT],
})
export class LeavesAbsencesModule {}
