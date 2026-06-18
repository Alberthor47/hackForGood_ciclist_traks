import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuditLogDocument = AuditLog & Document;

export enum AuditAction {
  PROPOSAL_CREATED = 'proposal_created',
  PROPOSAL_UPDATED = 'proposal_updated',
  PROPOSAL_DELETED = 'proposal_deleted',
  PROPOSAL_HIDDEN = 'proposal_hidden',
  PROPOSAL_RESTORED = 'proposal_restored',
  PROPOSAL_REJECTED = 'proposal_rejected',
  USER_LOGIN = 'user_login',
  ADMIN_ACTION = 'admin_action',
}

@Schema({ timestamps: false, collection: 'audit_logs' })
export class AuditLog {
  @Prop({ required: true, enum: AuditAction })
  action: AuditAction;

  // Internal user ID performing the action
  @Prop({ required: true })
  actorId: string;

  // Pseudonymous display name at time of action
  @Prop({ required: true })
  actorDisplayName: string;

  // Optional reference to the affected proposal
  @Prop({ type: Types.ObjectId, default: null })
  proposalId: Types.ObjectId | null;

  // Hashed IP address — no raw IP stored
  @Prop({ required: false })
  ipHash: string;

  @Prop({ required: true, default: () => new Date() })
  timestamp: Date;

  // Optional free-form detail (e.g., moderation reason)
  @Prop({ type: String, default: null })
  detail: string | null;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
// Append-only — no update operations; index for audit queries
AuditLogSchema.index({ actorId: 1, timestamp: -1 });
AuditLogSchema.index({ proposalId: 1, timestamp: -1 });
AuditLogSchema.index({ action: 1, timestamp: -1 });
