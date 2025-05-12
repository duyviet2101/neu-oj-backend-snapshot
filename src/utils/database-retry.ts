import { Logger } from '@nestjs/common';

/**
 * Executes a database operation with retry logic for handling database timeouts
 * @param operation Function performing the database operation
 * @param maxRetries Maximum number of retry attempts (default: 3)
 * @param logger Logger instance for error reporting
 * @param operationName Name of the operation for logging
 * @returns Result of the database operation
 */
export async function withDatabaseRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  logger: Logger,
  operationName = 'database operation',
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Check if this is a timeout or connection error that should be retried
      const isRetryableError =
        error.name === 'MongoNetworkError' ||
        error.name === 'MongoTimeoutError' ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ECONNREFUSED' ||
        error.message.includes('timeout');

      if (!isRetryableError || attempt === maxRetries) {
        logger.error(
          `Failed ${operationName} after ${attempt} attempts: ${error.message}`,
          error.stack,
        );
        throw error;
      }

      const delay = Math.min(100 * Math.pow(2, attempt), 2000); // Exponential backoff, max 2s
      logger.warn(
        `Retrying ${operationName} after error (attempt ${attempt}/${maxRetries}): ${error.message}`,
      );

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}
