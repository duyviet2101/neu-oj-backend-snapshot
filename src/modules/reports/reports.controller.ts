import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import {
  CreateReportReqDto,
  ListReportsReqDto,
  UpdateReportStatusReqDto,
} from '@/modules/reports/dto';
import { ReportResDto } from './dto/report.res.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { AuthGuard } from '@/guards/auth.guard';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { JwtPayloadType } from '@/modules/auth/types/jwt-payload.type';
import { AuthOptional } from '@/decorators/auth-optional.decorator';
import { Throttle } from '@nestjs/throttler';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @AuthOptional()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  async create(
    @Body() createReportDto: CreateReportReqDto,
    @CurrentUser() user?: JwtPayloadType,
  ): Promise<ReportResDto> {
    return this.reportsService.create(createReportDto, user?.id);
  }

  @Get()
  @AuthOptional()
  async findAll(
    @Query() query: ListReportsReqDto,
    @CurrentUser() user?: JwtPayloadType,
  ): Promise<OffsetPaginatedDto<ReportResDto>> {
    // For now, assume non-admin users. Admin check can be added later
    const isAdmin = true; // TODO: Implement admin role check
    return this.reportsService.findMany(query, user?.id, isAdmin);
  }

  @Get('stats')
  @UseGuards(AuthGuard)
  async getStats(): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
    closed: number;
    rejected: number;
  }> {
    // TODO: Add admin role check
    return this.reportsService.getReportStats();
  }

  @Get(':id')
  @AuthOptional()
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user?: JwtPayloadType,
  ): Promise<ReportResDto> {
    // For now, assume non-admin users. Admin check can be added later
    const isAdmin = true; // TODO: Implement admin role check
    return this.reportsService.findOne(id, user?.id, isAdmin);
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard)
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateReportStatusReqDto,
    @CurrentUser() user: JwtPayloadType,
  ): Promise<ReportResDto> {
    // TODO: Add admin role check
    return this.reportsService.updateStatus(id, updateStatusDto, user.id);
  }
}
