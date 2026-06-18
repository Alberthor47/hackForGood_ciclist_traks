import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument, AuditAction } from '../schemas/audit-log.schema';
import { hashValue } from '../common/hash.util';

export interface LogAuditParams {
  action: AuditAction;
  actorId: string;
  actorDisplayName: string;
  proposalId?: Types.ObjectId | string;
  ip?: string;
  detail?: string;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(AuditLog.name) private readonly auditModel: Model<AuditLogDocument>,
  ) {}

  async log(params: LogAuditParams): Promise<void> {
    const entry = new this.auditModel({
      action: params.action,
      actorId: params.actorId,
      actorDisplayName: params.actorDisplayName,
      proposalId: params.proposalId
        ? new Types.ObjectId(params.proposalId.toString())
        : null,
      ipHash: params.ip ? hashValue(params.ip) : undefined,
      detail: params.detail ?? null,
      timestamp: new Date(),
    });
    await entry.save();
  }
}
