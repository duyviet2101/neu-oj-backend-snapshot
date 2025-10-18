import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { forwardRef, Inject, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Submission } from '@/schemas/submission.schema';
import {
  StatusSubmissionEnum,
  StatusTestCaseSubmissionEnum,
} from '@/constants/entity.enum.constant';
import { SubmissionsService } from './submissions.service';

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

@Processor('submissions-queue')
export class SubmissionsQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(SubmissionsQueueProcessor.name);

  constructor(
    @InjectModel(Submission.name)
    private readonly submissionModel: Model<Submission>,
    @Inject(forwardRef(() => SubmissionsService))
    private readonly submissionsService: SubmissionsService,
  ) {
    super();
  }

  async process(job: Job<PrepareTestCaseJobData>) {
    // Only process 'prepare-testcase' jobs
    if (job.name !== 'prepare-testcase') {
      this.logger.warn(`Skipping unknown job type: ${job.name}`);
      return { success: false, skipped: true, reason: 'Unknown job type' };
    }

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
}
