import { Queue, Worker, ConnectionOptions } from 'bullmq';
import { logger } from '../../utils/logging';

/**
 * Shared BullMQ Redis connection options with TCP keep-alive and deterministic
 * reconnect strategy to prevent idle socket ECONNRESET drops across Docker bridges.
 */
export const getRedisConnectionOptions = (): ConnectionOptions => ({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  keepAlive: 30000,
  connectTimeout: 10000,
  retryStrategy: (times: number) => Math.min(times * 500, 10000),
});

const logBullMqError = (label: string, err: Error): void => {
  const code = (err as NodeJS.ErrnoException)?.code;
  if (code === 'ECONNRESET' || code === 'ETIMEDOUT' || code === 'EPIPE') {
    logger.warn(`[BullMQ:${label}] Transient Redis connection error (${code}): ${err.message}`);
  } else {
    logger.error(`[BullMQ:${label}] Redis/BullMQ error: ${err.message}`);
  }
};

/**
 * Attach deterministic error and stall handlers to BullMQ Queue/Worker instances
 * so transient Redis socket resets (ECONNRESET) are logged with context instead of
 * emitting raw unhandled error stack traces.
 */
export const attachQueueErrorHandlers = <T extends Queue | Worker>(instance: T, label: string): T => {
  if (instance instanceof Worker) {
    instance.on('error', (err: Error) => logBullMqError(label, err));
    instance.on('stalled', (jobId: string) => {
      logger.warn(`[BullMQ:${label}] Job ${jobId} stalled and will be re-evaluated.`);
    });
  } else {
    instance.on('error', (err: Error) => logBullMqError(label, err));
  }

  return instance;
};
