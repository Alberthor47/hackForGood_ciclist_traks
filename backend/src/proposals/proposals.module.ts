import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Proposal, ProposalSchema } from '../schemas/proposal.schema';
import { ModerationAction, ModerationActionSchema } from '../schemas/moderation-action.schema';
import { ProposalsService } from './proposals.service';
import { ProposalsController } from './proposals.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Proposal.name, schema: ProposalSchema },
      { name: ModerationAction.name, schema: ModerationActionSchema },
    ]),
    AuditModule,
  ],
  providers: [ProposalsService],
  controllers: [ProposalsController],
})
export class ProposalsModule {}
