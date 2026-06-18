import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ProposalDocument = Proposal & Document;

export enum ProposalStatus {
  PUBLISHED = 'published',
  HIDDEN = 'hidden',
  REJECTED = 'rejected',
}

export enum ProposalCategory {
  CYCLING_INFRASTRUCTURE = 'cycling_infrastructure',
  SAFETY = 'safety',
  SERVICES = 'services',
  CONNECTIVITY = 'connectivity',
  OTHER = 'other',
}

export class GeoJsonGeometry {
  @Prop({ required: true, enum: ['Point', 'LineString', 'Polygon'] })
  type: 'Point' | 'LineString' | 'Polygon';

  // For Point: [lng, lat]; LineString: [[lng,lat],...]; Polygon: [[[lng,lat],...]]
  @Prop({ required: true, type: [] })
  coordinates: number[] | number[][] | number[][][];
}

@Schema({ timestamps: true, collection: 'proposals' })
export class Proposal {
  @Prop({ required: true, maxlength: 200 })
  title: string;

  @Prop({ required: true, maxlength: 5000 })
  description: string;

  @Prop({
    required: true,
    enum: ProposalCategory,
    default: ProposalCategory.OTHER,
  })
  category: ProposalCategory;

  @Prop({ required: true, type: GeoJsonGeometry })
  location: GeoJsonGeometry;

  @Prop({
    required: true,
    enum: ProposalStatus,
    default: ProposalStatus.PUBLISHED,
  })
  status: ProposalStatus;

  // Internal reference only — never returned in public API responses
  @Prop({ required: true })
  creatorId: string;

  // Pseudonymous public display name — no PII
  @Prop({ required: true, maxlength: 100 })
  creatorDisplayName: string;

  @Prop({ default: 0 })
  supportCount: number;

  @Prop({ type: [String], default: [] })
  tags: string[];

  // Moderation
  @Prop({ type: String, default: null })
  moderationReason: string | null;

  @Prop({ type: Date, default: null })
  moderatedAt: Date | null;
}

export const ProposalSchema = SchemaFactory.createForClass(Proposal);

// Geospatial index for map queries
ProposalSchema.index({ location: '2dsphere' });
// Compound indexes for list API filters
ProposalSchema.index({ status: 1, category: 1, createdAt: -1 });
ProposalSchema.index({ creatorId: 1, createdAt: -1 });
