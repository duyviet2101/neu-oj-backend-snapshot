import { registerAs } from '@nestjs/config';
import { IsInt, IsOptional, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export type QueueConfigType = {
  // Job delays
  jobDelayMs: number;

  // Retry settings
  maxAttempts: number;
  backoffDelayMs: number;

  // Job lifecycle
  removeOnCompleteCount: number;
  removeOnFailCount: number;

  // Job timeouts
  jobTimeoutMs: number;

  // HTTP timeouts
  httpTimeoutMs: number;

  // Status update polling
  statusUpdateDelayMs: number;
  statusUpdateMaxAttempts: number;
};

export class QueueConfig {
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(10000)
  @IsOptional()
  JOB_DELAY_MS: number = 1;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(10)
  @IsOptional()
  MAX_ATTEMPTS: number = 3;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1000)
  @Max(60000)
  @IsOptional()
  BACKOFF_DELAY_MS: number = 2000;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  REMOVE_ON_COMPLETE_COUNT: number = 10;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  REMOVE_ON_FAIL_COUNT: number = 5;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(30000)
  @Max(600000)
  @IsOptional()
  JOB_TIMEOUT_MS: number = 300000; // 5 minutes

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(10000)
  @Max(600000)
  @IsOptional()
  HTTP_TIMEOUT_MS: number = 600000; // 10 minutes

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1000)
  @Max(30000)
  @IsOptional()
  STATUS_UPDATE_DELAY_MS: number = 3000; // 3 seconds between polls

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(10)
  @Max(200)
  @IsOptional()
  STATUS_UPDATE_MAX_ATTEMPTS: number = 60; // Max 60 attempts (~3 minutes with 3s delay)
}

export default registerAs<QueueConfigType>('queue', (): QueueConfigType => {
  return {
    jobDelayMs: parseInt(process.env.JOB_DELAY_MS || '1'),
    maxAttempts: parseInt(process.env.MAX_ATTEMPTS || '3'),
    backoffDelayMs: parseInt(process.env.BACKOFF_DELAY_MS || '2000'),
    removeOnCompleteCount: parseInt(
      process.env.REMOVE_ON_COMPLETE_COUNT || '10',
    ),
    removeOnFailCount: parseInt(process.env.REMOVE_ON_FAIL_COUNT || '5'),
    jobTimeoutMs: parseInt(process.env.JOB_TIMEOUT_MS || '300000'),
    httpTimeoutMs: parseInt(process.env.HTTP_TIMEOUT_MS || '600000'),
    statusUpdateDelayMs: parseInt(process.env.STATUS_UPDATE_DELAY_MS || '3000'),
    statusUpdateMaxAttempts: parseInt(
      process.env.STATUS_UPDATE_MAX_ATTEMPTS || '60',
    ),
  };
});
