import { Job, Queue, Worker } from 'bullmq';
import { refreshMetadata } from '../utils/integration';

import { getMangaPath, updateExistingMangaMetadata } from '../utils/mangal';
import { attachQueueErrorHandlers, getRedisConnectionOptions } from './redis';

export interface IUpdateMetadataWorkerData {
  libraryPath: string;
  mangaTitle: string;
}

let updateMetadataWorkerInstance: Worker | null = null;

export const startUpdateMetadataWorker = (): Worker => {
  if (updateMetadataWorkerInstance) return updateMetadataWorkerInstance;
  updateMetadataWorkerInstance = new Worker(
    'updateMetadataQueue',
    async (job: Job) => {
      const { libraryPath, mangaTitle }: IUpdateMetadataWorkerData = job.data;
      try {
        await updateExistingMangaMetadata(libraryPath, mangaTitle);
        await refreshMetadata(mangaTitle);
        await job.updateProgress(100);
      } catch (err) {
        await job.log(`${err}`);
        throw err;
      }
    },
    {
      connection: getRedisConnectionOptions(),
      concurrency: 5,
      lockDuration: 1000 * 60 * 5,
      lockRenewTime: 1000 * 15,
    },
  );
  attachQueueErrorHandlers(updateMetadataWorkerInstance, 'updateMetadataWorker');
  return updateMetadataWorkerInstance;
};

export const updateMetadataQueue = attachQueueErrorHandlers(
  new Queue('updateMetadataQueue', {
    connection: getRedisConnectionOptions(),
    defaultJobOptions: {
      removeOnComplete: true,
      attempts: 10,
      backoff: {
        type: 'fixed',
        delay: 1000 * 60 * 2,
      },
    },
  }),
  'updateMetadataQueue',
);

export const scheduleUpdateMetadata = async (libraryPath: string, mangaTitle: string) => {
  await updateMetadataQueue.add(getMangaPath(libraryPath, mangaTitle), {
    libraryPath,
    mangaTitle,
  });
};
