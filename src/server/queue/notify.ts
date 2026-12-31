import { Job, Queue, Worker } from 'bullmq';
import { sendNotification } from '../utils/notification';
import { attachQueueErrorHandlers, getRedisConnectionOptions } from './redis';

export interface INotificationWorkerData {
  chapterIndex: number;
  chapterFileName: string;
  mangaTitle: string;
  source: string;
  url?: string;
}

let notificationWorkerInstance: Worker | null = null;

export const startNotificationWorker = (): Worker => {
  if (notificationWorkerInstance) return notificationWorkerInstance;
  notificationWorkerInstance = new Worker(
    'notificationQueue',
    async (job: Job) => {
      const { chapterIndex, chapterFileName, mangaTitle, source, url }: INotificationWorkerData = job.data;
      try {
        await sendNotification(
          'Chapter grabbed',
          `Chapter #${chapterIndex + 1} downloaded as ${chapterFileName} for ${mangaTitle} from ${source}`,
          url,
        );
        await job.updateProgress(100);
      } catch (err) {
        await job.log(`${err}`);
        throw err;
      }
    },
    {
      connection: getRedisConnectionOptions(),
      concurrency: 30,
      limiter: {
        max: 30,
        duration: 1000 * 2,
      },
    },
  );
  attachQueueErrorHandlers(notificationWorkerInstance, 'notificationWorker');
  return notificationWorkerInstance;
};

export const notificationQueue = attachQueueErrorHandlers(
  new Queue('notificationQueue', {
    connection: getRedisConnectionOptions(),
    defaultJobOptions: {
      removeOnComplete: true,
      attempts: 20,
      backoff: {
        type: 'fixed',
        delay: 1000 * 60 * 2,
      },
    },
  }),
  'notificationQueue',
);
