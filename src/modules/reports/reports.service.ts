import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Report, ReportDocument } from '@/schemas/report.schema';
import { FilterQuery, Model } from 'mongoose';
import { CreateReportReqDto } from './dto/create-report.req.dto';
import { ListReportsReqDto } from './dto/list-reports.req.dto';
import { UpdateReportStatusReqDto } from './dto/update-report-status.req.dto';
import { ReportResDto } from './dto/report.res.dto';
import { OffsetPaginatedDto } from '@/common/dto/offset-pagination/paginated.dto';
import { plainToInstance } from 'class-transformer';
import { paginate } from '@/utils/offset-pagination';
import { ReportStatusEnum } from '@/constants/entity.enum.constant';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectModel(Report.name)
    private reportModel: Model<Report>,
  ) {}

  async create(
    createReportDto: CreateReportReqDto,
    userId?: string,
  ): Promise<ReportResDto> {
    try {
      const reportData: any = {
        ...createReportDto,
      };

      // If user is authenticated and not anonymous, link to user
      if (userId && !createReportDto.anonymousReport) {
        reportData.reportedBy = userId;
      }

      const createdReport = new this.reportModel(reportData);
      const savedReport = await createdReport.save();

      this.logger.log(`Report created: ${savedReport._id}`);

      return plainToInstance(
        ReportResDto,
        savedReport.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(`Error creating report: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findMany(
    reqDto: ListReportsReqDto,
    userId?: string,
    isAdmin = false,
  ): Promise<OffsetPaginatedDto<ReportResDto>> {
    try {
      const queries: FilterQuery<Report> = {};

      // Filter by status
      if (reqDto.status) {
        queries.status = reqDto.status;
      }

      // Filter by category
      if (reqDto.category) {
        queries.category = reqDto.category;
      }

      // Filter by priority
      if (reqDto.priority) {
        queries.priority = reqDto.priority;
      }

      // Filter by anonymous reports
      if (reqDto.anonymousReport !== undefined) {
        queries.anonymousReport = reqDto.anonymousReport;
      }

      // Filter by user's own reports
      if (reqDto.myReports && userId) {
        queries.reportedBy = userId;
      }

      // If not admin, only show own reports or anonymous reports with email
      if (!isAdmin && userId) {
        queries.$or = [
          { reportedBy: userId },
          { anonymousReport: true, email: { $exists: true } },
        ];
      } else if (!isAdmin && !userId) {
        // Anonymous users can't see any reports
        queries._id = { $exists: false };
      }

      // Search functionality
      if (reqDto.q) {
        queries.$text = { $search: reqDto.q };
      }

      const [entities, metaDto] = await paginate<Report>(
        this.reportModel,
        reqDto,
        queries,
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(
          ReportResDto,
          entities.map((report) => report.toJSON({ flattenObjectIds: true })),
          { enableCircularCheck: true },
        ),
        metaDto,
      );
    } catch (error) {
      this.logger.error(`Error finding reports: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(
    id: string,
    userId?: string,
    isAdmin = false,
  ): Promise<ReportResDto> {
    try {
      const report = await this.reportModel.findById(id);

      if (!report) {
        throw new NotFoundException('Report not found');
      }

      // Access control: user can only see their own reports or admin can see all
      if (!isAdmin) {
        if (
          report.reportedBy?.toString() !== userId &&
          !(report.anonymousReport && report.email)
        ) {
          throw new NotFoundException('Report not found');
        }
      }

      return plainToInstance(
        ReportResDto,
        report.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error finding report ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async updateStatus(
    id: string,
    updateDto: UpdateReportStatusReqDto,
    adminId: string,
  ): Promise<ReportResDto> {
    try {
      const updateData: any = {
        status: updateDto.status,
        assignedTo: adminId,
      };

      if (updateDto.adminNotes) {
        updateData.adminNotes = updateDto.adminNotes;
      }

      if (updateDto.resolutionNotes) {
        updateData.resolutionNotes = updateDto.resolutionNotes;
      }

      // Set resolved date if status is resolved or closed
      if (
        updateDto.status === ReportStatusEnum.RESOLVED ||
        updateDto.status === ReportStatusEnum.CLOSED
      ) {
        updateData.resolvedAt = new Date();
      }

      const updatedReport = await this.reportModel.findByIdAndUpdate(
        id,
        updateData,
        { new: true },
      );

      if (!updatedReport) {
        throw new NotFoundException('Report not found');
      }

      this.logger.log(`Report ${id} status updated to ${updateDto.status}`);

      return plainToInstance(
        ReportResDto,
        updatedReport.toJSON({ flattenObjectIds: true }),
        { enableCircularCheck: true },
      );
    } catch (error) {
      this.logger.error(
        `Error updating report ${id}: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getReportStats(): Promise<{
    total: number;
    pending: number;
    inProgress: number;
    resolved: number;
    closed: number;
    rejected: number;
  }> {
    try {
      const [total, pending, inProgress, resolved, closed, rejected] =
        await Promise.all([
          this.reportModel.countDocuments(),
          this.reportModel.countDocuments({
            status: ReportStatusEnum.PENDING,
          }),
          this.reportModel.countDocuments({
            status: ReportStatusEnum.IN_PROGRESS,
          }),
          this.reportModel.countDocuments({
            status: ReportStatusEnum.RESOLVED,
          }),
          this.reportModel.countDocuments({ status: ReportStatusEnum.CLOSED }),
          this.reportModel.countDocuments({
            status: ReportStatusEnum.REJECTED,
          }),
        ]);

      return {
        total,
        pending,
        inProgress,
        resolved,
        closed,
        rejected,
      };
    } catch (error) {
      this.logger.error(
        `Error getting report stats: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}
