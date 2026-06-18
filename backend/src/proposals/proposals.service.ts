import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Proposal,
  ProposalDocument,
  ProposalStatus,
} from '../schemas/proposal.schema';
import {
  ModerationAction,
  ModerationActionDocument,
  ModerationActionType,
} from '../schemas/moderation-action.schema';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '../schemas/audit-log.schema';
import {
  CreateProposalDto,
  UpdateProposalDto,
  ModerateProposalDto,
  ListProposalsQueryDto,
} from './dto/proposal.dto';
import { wrapResponse, wrapPaginated } from '../common/response.util';

@Injectable()
export class ProposalsService {
  constructor(
    @InjectModel(Proposal.name)
    private readonly proposalModel: Model<ProposalDocument>,
    @InjectModel(ModerationAction.name)
    private readonly moderationModel: Model<ModerationActionDocument>,
    private readonly auditService: AuditService,
  ) {}

  // ── Public read ────────────────────────────────────────────────────────────

  async findAll(query: ListProposalsQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { status: ProposalStatus.PUBLISHED };
    if (query.category) filter.category = query.category;

    if (query.bbox) {
      const parts = query.bbox.split(',').map(Number);
      if (parts.length !== 4 || parts.some(isNaN)) {
        throw new BadRequestException(
          'bbox must be minLng,minLat,maxLng,maxLat',
        );
      }
      const [minLng, minLat, maxLng, maxLat] = parts;
      filter.location = {
        $geoIntersects: {
          $geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [minLng, minLat],
                [maxLng, minLat],
                [maxLng, maxLat],
                [minLng, maxLat],
                [minLng, minLat],
              ],
            ],
          },
        },
      };
    }

    const [docs, total] = await Promise.all([
      this.proposalModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.proposalModel.countDocuments(filter).exec(),
    ]);

    return wrapPaginated(docs.map(this.toPublic), page, limit, total);
  }

  async findOne(id: string) {
    const doc = await this.proposalModel
      .findOne({
        _id: new Types.ObjectId(id),
        status: ProposalStatus.PUBLISHED,
      })
      .lean()
      .exec();
    if (!doc)
      throw new NotFoundException({
        code: 'PROPOSAL_NOT_FOUND',
        message: 'Proposal not found.',
      });
    return wrapResponse(this.toPublic(doc));
  }

  async getHeatmap() {
    // Return lightweight points (centroid of geometry) for all published proposals
    const docs = await this.proposalModel
      .find({ status: ProposalStatus.PUBLISHED })
      .select({ location: 1, category: 1 })
      .lean()
      .exec();

    const points = docs.map((d) => {
      const geo = d.location as any;
      let lat: number, lng: number;
      if (geo.type === 'Point') {
        [lng, lat] = geo.coordinates as number[];
      } else if (geo.type === 'LineString') {
        const coords = geo.coordinates as number[][];
        const mid = Math.floor(coords.length / 2);
        [lng, lat] = coords[mid];
      } else {
        // Polygon: use first coordinate of outer ring
        const ring = (geo.coordinates as number[][][])[0];
        [lng, lat] = ring[0];
      }
      return { lat, lng, category: d.category };
    });

    return wrapResponse(points);
  }

  // ── Internal write ─────────────────────────────────────────────────────────

  async create(
    dto: CreateProposalDto,
    actor: { id: string; displayName: string },
    ip?: string,
  ) {
    const doc = new this.proposalModel({
      ...dto,
      status: ProposalStatus.PUBLISHED,
      creatorId: actor.id,
      creatorDisplayName: actor.displayName,
    });
    const saved = await doc.save();
    await this.auditService.log({
      action: AuditAction.PROPOSAL_CREATED,
      actorId: actor.id,
      actorDisplayName: actor.displayName,
      proposalId: saved._id,
      ip,
      detail: dto.title,
    });
    return wrapResponse(this.toPublic(saved.toObject()));
  }

  async update(
    id: string,
    dto: UpdateProposalDto,
    actor: { id: string; displayName: string },
    ip?: string,
  ) {
    const doc = await this.proposalModel
      .findById(new Types.ObjectId(id))
      .exec();
    if (!doc)
      throw new NotFoundException({
        code: 'PROPOSAL_NOT_FOUND',
        message: 'Proposal not found.',
      });
    Object.assign(doc, dto);
    const saved = await doc.save();
    await this.auditService.log({
      action: AuditAction.PROPOSAL_UPDATED,
      actorId: actor.id,
      actorDisplayName: actor.displayName,
      proposalId: saved._id,
      ip,
    });
    return wrapResponse(this.toPublic(saved.toObject()));
  }

  async softDelete(
    id: string,
    actor: { id: string; displayName: string; isAdmin: boolean },
    ip?: string,
  ) {
    const doc = await this.proposalModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id) },
        { status: ProposalStatus.HIDDEN },
        { new: true },
      )
      .exec();
    if (!doc)
      throw new NotFoundException({
        code: 'PROPOSAL_NOT_FOUND',
        message: 'Proposal not found.',
      });

    await this.auditService.log({
      action: AuditAction.PROPOSAL_DELETED,
      actorId: actor.id,
      actorDisplayName: actor.displayName,
      proposalId: doc._id,
      ip,
    });
    return wrapResponse({ id });
  }

  async moderate(
    id: string,
    dto: ModerateProposalDto,
    actor: { id: string; displayName: string },
    ip?: string,
  ) {
    const statusMap: Record<string, ProposalStatus> = {
      hide: ProposalStatus.HIDDEN,
      restore: ProposalStatus.PUBLISHED,
      reject: ProposalStatus.REJECTED,
    };
    const auditMap: Record<string, AuditAction> = {
      hide: AuditAction.PROPOSAL_HIDDEN,
      restore: AuditAction.PROPOSAL_RESTORED,
      reject: AuditAction.PROPOSAL_REJECTED,
    };
    const moderationMap: Record<string, ModerationActionType> = {
      hide: ModerationActionType.HIDE,
      restore: ModerationActionType.RESTORE,
      reject: ModerationActionType.REJECT,
    };

    const doc = await this.proposalModel
      .findByIdAndUpdate(
        new Types.ObjectId(id),
        {
          status: statusMap[dto.action],
          moderationReason: dto.reason,
          moderatedAt: new Date(),
        },
        { new: true },
      )
      .exec();
    if (!doc)
      throw new NotFoundException({
        code: 'PROPOSAL_NOT_FOUND',
        message: 'Proposal not found.',
      });

    await this.moderationModel.create({
      proposalId: doc._id,
      action: moderationMap[dto.action],
      moderatorId: actor.id,
      reason: dto.reason,
    });

    await this.auditService.log({
      action: auditMap[dto.action],
      actorId: actor.id,
      actorDisplayName: actor.displayName,
      proposalId: doc._id,
      ip,
      detail: dto.reason,
    });

    return wrapResponse({ id, status: doc.status });
  }

  // ── Private ────────────────────────────────────────────────────────────────

  /** Strip internal fields from public-facing responses */
  private toPublic(doc: any) {
    const { creatorId, __v, ...rest } = doc;
    return { ...rest, id: rest._id };
  }
}
