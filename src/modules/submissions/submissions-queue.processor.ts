import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import {
  forwardRef,
  Inject,
  Logger,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Submission } from '@/schemas/submission.schema';
import {
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
} from '@/constants/entity.enum.constant';
import { SubmissionsService } from './submissions.service';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { AllConfigType } from '@/config/config.type';
import { ProblemSubmission } from '@/schemas/problem-submission.schema';

export interface PrepareTestCaseJobData {
  submissionId: string;
  problemId: string;
  contestId: string;
  isMultipleFiles: boolean;
  language: {
    id: number;
    name: string;
  };
  answer: any;
}

export interface UpdateStatusJobData {
  submissionId: string;
  inContest: boolean;
  attempt: number;
}

@Processor('submissions-queue')
export class SubmissionsQueueProcessor
  extends WorkerHost
  implements OnApplicationBootstrap
{
  private readonly logger = new Logger(SubmissionsQueueProcessor.name);

  constructor(
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    @InjectModel(ProblemSubmission.name)
    private readonly problemSubmissionModel: Model<ProblemSubmission>,
    @Inject(forwardRef(() => SubmissionsService))
    private readonly submissionsService: SubmissionsService,
    @InjectQueue('submissions-queue')
    private readonly submissionsQueue: Queue,
    private readonly configService: ConfigService<AllConfigType>,
  ) {
    super();
  }

  async onApplicationBootstrap() {
    this.logger.log('SubmissionsQueueProcessor initialized');

    // Add worker event listeners for error handling
    const worker = this.worker;
    if (worker) {
      worker.on('failed', (job, error) => {
        this.logger.error(`Job ${job?.id} failed: ${error.message}`);
      });

      worker.on('error', (error) => {
        this.logger.error(`Worker error: ${error.message}`);
      });
    }

    // Recover pending submissions on startup
    await this.recoverPendingSubmissions();
  }

  /**
   * Find submissions that are still pending and schedule status update jobs for them.
   * This handles the case where server restarts while submissions are being processed.
   */
  private async recoverPendingSubmissions() {
    try {
      const queueConfig = this.configService.getOrThrow('queue', {
        infer: true,
      });

      // Find pending problem submissions (not in contest)
      const pendingProblemSubmissions = await this.problemSubmissionModel
        .find({
          status: {
            $in: [
              StatusSubmissionEnum.InQueue,
              StatusSubmissionEnum.Processing,
            ],
          },
          isTest: false,
        })
        .populate('problem', '_id')
        .select('_id problem')
        .lean();

      // Find pending contest submissions
      const pendingContestSubmissions = await this.submissionModel
        .find({
          status: {
            $in: [
              StatusSubmissionEnum.InQueue,
              StatusSubmissionEnum.Processing,
            ],
          },
          isTest: false,
        })
        .populate('problem', '_id')
        .populate('contest', '_id')
        .select('_id problem contest')
        .lean();

      let scheduledCount = 0;

      // Schedule jobs for problem submissions
      for (const submission of pendingProblemSubmissions) {
        // Skip if problem no longer exists
        if (!submission.problem) {
          this.logger.warn(
            `Skipping recovery for submission ${submission._id}: problem no longer exists`,
          );
          continue;
        }

        const jobId = `update-status-${submission._id.toString()}-1`;
        const existingJob = await this.submissionsQueue.getJob(jobId);

        if (!existingJob) {
          await this.submissionsQueue.add(
            'update-status',
            {
              submissionId: submission._id.toString(),
              inContest: false,
              attempt: 1,
            } as UpdateStatusJobData,
            {
              delay: queueConfig.statusUpdateDelayMs,
              jobId,
              removeOnComplete: true,
              removeOnFail: queueConfig.removeOnFailCount,
            },
          );
          scheduledCount++;
        }
      }

      // Schedule jobs for contest submissions
      for (const submission of pendingContestSubmissions) {
        // Skip if problem or contest no longer exists
        if (!submission.problem || !submission.contest) {
          this.logger.warn(
            `Skipping recovery for submission ${submission._id}: problem or contest no longer exists`,
          );
          continue;
        }

        const jobId = `update-status-${submission._id.toString()}-1`;
        const existingJob = await this.submissionsQueue.getJob(jobId);

        if (!existingJob) {
          await this.submissionsQueue.add(
            'update-status',
            {
              submissionId: submission._id.toString(),
              inContest: true,
              attempt: 1,
            } as UpdateStatusJobData,
            {
              delay: queueConfig.statusUpdateDelayMs,
              jobId,
              removeOnComplete: true,
              removeOnFail: queueConfig.removeOnFailCount,
            },
          );
          scheduledCount++;
        }
      }

      if (scheduledCount > 0) {
        this.logger.log(
          `Recovered ${scheduledCount} pending submissions on startup`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Failed to recover pending submissions: ${error.message}`,
      );
    }
  }

  async process(job: Job<PrepareTestCaseJobData | UpdateStatusJobData>) {
    switch (job.name) {
      case 'prepare-testcase':
        return this.processPrepareTestCase(job as Job<PrepareTestCaseJobData>);
      case 'update-status':
        return this.processUpdateStatus(job as Job<UpdateStatusJobData>);
      default:
        this.logger.warn(`Skipping unknown job type: ${job.name}`);
        return { success: false, skipped: true, reason: 'Unknown job type' };
    }
  }

  private async processPrepareTestCase(job: Job<PrepareTestCaseJobData>) {
    const {
      submissionId,
      problemId,
      contestId,
      isMultipleFiles,
      language,
      answer,
    } = job.data;

    this.logger.log(
      `Processing prepare testcase job for submission: ${submissionId}`,
    );
    this.logger.debug(
      `Job details - ID: ${job.id}, Name: ${job.name}, Delay: ${job.opts?.delay || 0}ms`,
    );

    try {
      // Skip if language id is 999 (special case)
      if (language.id === 999) {
        this.logger.log(
          `Skipping submission ${submissionId} with language id 999`,
        );
        return { success: true, skipped: true };
      }

      // Reuse existing method from SubmissionsService
      const { testCases, tokens } =
        await this.submissionsService.prepareTestCasesForSubmission({
          problemId,
          contestId,
          isMultipleFiles,
          language,
          answer,
        });

      // Update submission with new test cases and tokens
      const updatedSubmission = await this.submissionModel.findOneAndUpdate(
        { _id: submissionId },
        {
          $set: {
            testCases: testCases.map((item) => ({
              testCase: item._id,
              status: StatusTestCaseSubmissionEnum.InQueue,
              token: tokens[item._id.toString()],
              type: item.type,
            })),
            status: StatusSubmissionEnum.InQueue,
          },
        },
        {
          new: true,
          upsert: false,
        },
      );

      if (updatedSubmission) {
        this.logger.log(`Successfully updated submission: ${submissionId}`);
        this.logger.debug(
          `Submission ${submissionId} now has ${updatedSubmission.testCases.length} test cases`,
        );
        return { success: true, submissionId, updated: true };
      } else {
        this.logger.warn(`Failed to update submission: ${submissionId}`);
        return {
          success: false,
          submissionId,
          error: 'Failed to update submission',
        };
      }
    } catch (error) {
      this.logger.error(
        `Error processing prepare testcase job for submission ${submissionId}:`,
        error,
      );
      throw error;
    }
  }

  private async processUpdateStatus(job: Job<UpdateStatusJobData>) {
    const { submissionId, inContest, attempt } = job.data;
    const queueConfig = this.configService.getOrThrow('queue', { infer: true });

    this.logger.log(
      `Processing update-status job for submission: ${submissionId} (attempt ${attempt}/${queueConfig.statusUpdateMaxAttempts})`,
    );

    try {
      // Get submission based on inContest flag
      const submission = inContest
        ? await this.submissionModel.findById(submissionId)
        : await this.problemSubmissionModel.findById(submissionId);

      if (!submission) {
        this.logger.warn(`Submission not found: ${submissionId}`);
        return { success: false, error: 'Submission not found' };
      }

      // Check if already completed
      if (
        submission.status !== StatusSubmissionEnum.InQueue &&
        submission.status !== StatusSubmissionEnum.Processing
      ) {
        this.logger.log(
          `Submission ${submissionId} already completed with status: ${submission.status}`,
        );
        return {
          success: true,
          status: submission.status,
          alreadyCompleted: true,
        };
      }

      // Call updateSubmissionStatus to poll Judge0 and update
      try {
        await this.submissionsService.updateSubmissionStatus(
          submissionId,
          undefined,
          inContest,
        );
      } catch (updateError) {
        this.logger.warn(
          `Failed to update status for submission ${submissionId}: ${updateError.message}`,
        );
        // Continue to schedule next poll attempt instead of failing
      }

      // Re-fetch to check if completed
      const updatedSubmission = inContest
        ? await this.submissionModel.findById(submissionId)
        : await this.problemSubmissionModel.findById(submissionId);

      // Handle null case (submission was deleted)
      if (!updatedSubmission) {
        this.logger.warn(
          `Submission ${submissionId} no longer exists, stopping polling`,
        );
        return { success: false, error: 'Submission no longer exists' };
      }

      if (
        updatedSubmission.status === StatusSubmissionEnum.InQueue ||
        updatedSubmission.status === StatusSubmissionEnum.Processing
      ) {
        // Still not completed, schedule another poll if attempts remaining
        if (attempt < queueConfig.statusUpdateMaxAttempts) {
          await this.submissionsQueue.add(
            'update-status',
            {
              submissionId,
              inContest,
              attempt: attempt + 1,
            } as UpdateStatusJobData,
            {
              delay: queueConfig.statusUpdateDelayMs,
              jobId: `update-status-${submissionId}-${attempt + 1}`,
              removeOnComplete: true,
              removeOnFail: queueConfig.removeOnFailCount,
            },
          );
          this.logger.debug(
            `Scheduled next poll for submission ${submissionId} (attempt ${attempt + 1})`,
          );
        } else {
          this.logger.warn(
            `Max attempts reached for submission ${submissionId}, stopping polling`,
          );
        }
      } else {
        this.logger.log(
          `Submission ${submissionId} completed with status: ${updatedSubmission.status}`,
        );
      }

      return {
        success: true,
        submissionId,
        status: updatedSubmission.status,
        attempt,
      };
    } catch (error) {
      this.logger.error(
        `Error processing update-status job for submission ${submissionId}:`,
        error.stack || error,
      );
      // Return instead of throw to prevent worker crash
      return {
        success: false,
        submissionId,
        error: error.message,
        attempt,
      };
    }
  }
}
