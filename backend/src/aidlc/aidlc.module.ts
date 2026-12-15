import { Module } from '@nestjs/common';
import { AidlcOrchestratorService } from './aidlc-orchestrator.service';
import { AidlcController } from './aidlc.controller';
import { AIDLC_REPOSITORY, PrismaAidlcRepository } from './aidlc.repository';

@Module({
  controllers: [AidlcController],
  providers: [{ provide: AIDLC_REPOSITORY, useClass: PrismaAidlcRepository }, AidlcOrchestratorService],
  exports: [AidlcOrchestratorService],
})
export class AidlcModule {}

