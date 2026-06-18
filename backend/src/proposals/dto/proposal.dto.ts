import { IsString, IsEnum, IsArray, IsNumber, MaxLength, IsOptional, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProposalCategory } from '../../schemas/proposal.schema';

export class GeoJsonGeometryDto {
  @ApiProperty({ enum: ['Point', 'LineString', 'Polygon'], example: 'LineString' })
  @IsEnum(['Point', 'LineString', 'Polygon'])
  type: 'Point' | 'LineString' | 'Polygon';

  @ApiProperty({
    description: 'Point: [lng,lat]. LineString: [[lng,lat],...]. Polygon: [[[lng,lat],...]]',
    example: [[-99.1332, 19.4326], [-99.1500, 19.4400]],
  })
  @IsArray()
  @ArrayMinSize(1)
  coordinates: number[] | number[][] | number[][][];
}

export class CreateProposalDto {
  @ApiProperty({ maxLength: 200, example: 'Ciclovía en Av. Insurgentes Norte' })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiProperty({ maxLength: 5000 })
  @IsString()
  @MaxLength(5000)
  description: string;

  @ApiProperty({ enum: ProposalCategory })
  @IsEnum(ProposalCategory)
  category: ProposalCategory;

  @ApiProperty({ type: GeoJsonGeometryDto })
  @ValidateNested()
  @Type(() => GeoJsonGeometryDto)
  location: GeoJsonGeometryDto;

  @ApiPropertyOptional({ type: [String], example: ['safety', 'north'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class UpdateProposalDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: ProposalCategory })
  @IsOptional()
  @IsEnum(ProposalCategory)
  category?: ProposalCategory;

  @ApiPropertyOptional({ type: GeoJsonGeometryDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoJsonGeometryDto)
  location?: GeoJsonGeometryDto;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class ModerateProposalDto {
  @ApiProperty({ enum: ['hide', 'restore', 'reject'] })
  @IsEnum(['hide', 'restore', 'reject'])
  action: 'hide' | 'restore' | 'reject';

  @ApiProperty({ maxLength: 500 })
  @IsString()
  @MaxLength(500)
  reason: string;
}

export class ListProposalsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number = 20;

  @ApiPropertyOptional({ enum: ProposalCategory })
  @IsOptional()
  @IsEnum(ProposalCategory)
  category?: ProposalCategory;

  @ApiPropertyOptional({ description: 'minLng,minLat,maxLng,maxLat', example: '-99.2,19.3,-99.1,19.5' })
  @IsOptional()
  @IsString()
  bbox?: string;
}
