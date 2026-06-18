import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ModerationActionDocument = ModerationAction & Document;

export enum ModerationActionType {
  HIDE = 'hide',
  RESTORE = 'restore',
  REJECT = 'reject',
}

@Schema({ timestamps: true, collection: 'moderation_actions' })
export class ModerationAction {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Proposal' })
  proposalId: Types.ObjectId;

  @Prop({ required: true, enum: ModerationActionType })
  action: ModerationActionType;

  // Internal admin user ID
  @Prop({ required: true })
  moderatorId: string;

  @Prop({ required: true, maxlength: 500 })
  reason: string;
}

export const ModerationActionSchema = SchemaFactory.createForClass(ModerationAction);
ModerationActionSchema.index({ proposalId: 1, createdAt: -1 });
