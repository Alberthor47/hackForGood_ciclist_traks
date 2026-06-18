import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query,
  UseGuards, Req, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { ProposalsService } from './proposals.service';
import { CreateProposalDto, UpdateProposalDto, ModerateProposalDto, ListProposalsQueryDto } from './dto/proposal.dto';
import { InternalUiGuard } from '../common/internal-ui.guard';

@ApiTags('proposals')
@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  // ── Public read endpoints ──────────────────────────────────────────────────

  @Get()
  @ApiOperation({ summary: 'List published proposals (paginated + filterable)' })
  @ApiResponse({ status: 200, description: 'Paginated list of proposals' })
  findAll(@Query() query: ListProposalsQueryDto) {
    return this.proposalsService.findAll(query);
  }

  @Get('heatmap')
  @ApiOperation({ summary: 'Get heatmap points for all published proposals' })
  @ApiResponse({ status: 200, description: 'Array of {lat, lng, category} points' })
  heatmap() {
    return this.proposalsService.getHeatmap();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single published proposal' })
  @ApiResponse({ status: 200, description: 'Proposal details' })
  @ApiResponse({ status: 404, description: 'Not found' })
  findOne(@Param('id') id: string) {
    return this.proposalsService.findOne(id);
  }

  // ── Internal write endpoints (authenticated) ───────────────────────────────

  @Post()
  @UseGuards(InternalUiGuard)
  @ApiOperation({ summary: 'Create a new proposal (internal UI only)' })
  @ApiResponse({ status: 201, description: 'Created proposal' })
  @ApiResponse({ status: 403, description: 'Internal UI only' })
  create(@Body() dto: CreateProposalDto, @Req() req: Request) {
    return this.proposalsService.create(
      dto,
      { id: 'internal-ui', displayName: 'Internal UI' },
      req.ip,
    );
  }

  @Patch(':id')
  @UseGuards(InternalUiGuard)
  @ApiOperation({ summary: 'Update proposal (internal UI only)' })
  update(@Param('id') id: string, @Body() dto: UpdateProposalDto, @Req() req: Request) {
    return this.proposalsService.update(
      id,
      dto,
      { id: 'internal-ui', displayName: 'Internal UI' },
      req.ip,
    );
  }

  @Delete(':id')
  @UseGuards(InternalUiGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft-delete proposal (internal UI only)' })
  remove(@Param('id') id: string, @Req() req: Request) {
    return this.proposalsService.softDelete(
      id,
      { id: 'internal-ui', displayName: 'Internal UI', isAdmin: true },
      req.ip,
    );
  }

  // ── Admin moderation endpoints ─────────────────────────────────────────────

  @Post(':id/moderate')
  @UseGuards(InternalUiGuard)
  @ApiOperation({ summary: 'Moderate a proposal: hide | restore | reject (internal UI only)' })
  @ApiResponse({ status: 403, description: 'Internal UI only' })
  moderate(@Param('id') id: string, @Body() dto: ModerateProposalDto, @Req() req: Request) {
    return this.proposalsService.moderate(
      id,
      dto,
      { id: 'internal-ui', displayName: 'Internal UI' },
      req.ip,
    );
  }
}
