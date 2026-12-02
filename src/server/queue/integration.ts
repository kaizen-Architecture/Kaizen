import { Job, Queue, Worker } from 'bullmq';
import { scanLibrary } from '../utils/integration';

let integrationWorkerInstance: Worker | null = null;

export const startIntegrationWorker = (): Worker => {
  if (integrationWorkerInstance) return integrationWorkerInstance;
  integrationWorkerInstance = new Worker(
    'integrationQueue',
    async (job: Job) => {
      try {
        await scanLibrary();
        await job.updateProgress(100);
      } catch (err) {
        await job.log(`${err}`);
        throw err;
      }
    },
    {
      connection: {
        host: process.env.REDIS_HOST,
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
      },
      concurrency: 1,
      lockDuration: 1000 * 60 * 5,
      lockRenewTime: 1000 * 15,
      limiter: {
        max: 1,
        duration: 1000 * 2,
      },
    },
  );
  return integrationWorkerInstance;
};

export const integrationQueue = new Queue('integrationQueue', {
  connection: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  },
  defaultJobOptions: {
    removeOnComplete: true,
    attempts: 20,
    backoff: {
      type: 'fixed',
      delay: 1000 * 60 * 2,
    },
  },
});
