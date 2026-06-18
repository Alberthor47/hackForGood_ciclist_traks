import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  // External subject ID from Google OAuth — used as the internal identity key
  @Prop({ required: true, unique: true })
  externalId: string;

  // Public pseudonymous display name — no PII
  @Prop({ required: true, maxlength: 100 })
  displayName: string;

  // Internal only: stored as a hash, never returned in any API response
  @Prop({ required: false, select: false })
  emailHash: string;

  @Prop({ default: false })
  isAdmin: boolean;

  @Prop({ type: Date, default: null })
  lastLoginAt: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ externalId: 1 });
