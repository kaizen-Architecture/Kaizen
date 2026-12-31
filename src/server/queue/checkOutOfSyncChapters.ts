import { OutOfSyncChapter } from '@prisma/client';
import { Job, Queue, Worker } from 'bullmq';
import path from 'path';
import { sanitizer } from '../../utils';
import { prisma } from '../db/client';
import { getOutOfSyncChapters } from '../utils/mangal';
import { syncDbWithFiles } from './checkChapters';
import { attachQueueErrorHandlers, getRedisConnectionOptions } from './redis';

export interface ICheckOutOfSyncChaptersWorkerData {
  mangaId: number;
}

let checkOutOfSyncChaptersWorkerInstance: Worker | null = null;

export const startCheckOutOfSyncChaptersWorker = (): Worker => {
  if (checkOutOfSyncChaptersWorkerInstance) return checkOutOfSyncChaptersWorkerInstance;
  checkOutOfSyncChaptersWorkerInstance = new Worker(
    'checkOutOfSyncChaptersQueue',
    async (job: Job) => {
      const { mangaId }: ICheckOutOfSyncChaptersWorkerData = job.data;
      try {
        const mangaInDb = await prisma.manga.findUniqueOrThrow({
          include: {
            library: true,
            chapters: {
              select: {
                id: true,
                fileName: true,
              },
            },
          },
          where: { id: mangaId },
        });
        await syncDbWithFiles(mangaInDb);
        const mangaDir = path.resolve(mangaInDb.library.path, sanitizer(mangaInDb.title));
        const scraperCore = mangaInDb.scraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';
        const toBeRemovedChapters = await getOutOfSyncChapters(mangaDir, mangaInDb.source, mangaInDb.title, scraperCore);

        await prisma.outOfSyncChapter.deleteMany({ where: { mangaId: mangaInDb.id } });
        await prisma.outOfSyncChapter.createMany({
          data: toBeRemovedChapters
            .map((outOfSyncChapterFile) => {
              const chapter = mangaInDb.chapters.find((c) => c.fileName === outOfSyncChapterFile.fileName);
              if (!chapter) {
                return undefined;
              }

              return {
                id: chapter.id,
                mangaId: mangaInDb.id,
              };
            })
            .filter((c) => c) as OutOfSyncChapter[],
        });
        await job.updateProgress(100);
      } catch (err) {
        await job.log(`${err}`);
        throw err;
      }
    },
    {
      connection: getRedisConnectionOptions(),
      concurrency: 1,
    },
  );
  attachQueueErrorHandlers(checkOutOfSyncChaptersWorkerInstance, 'checkOutOfSyncChaptersWorker');
  return checkOutOfSyncChaptersWorkerInstance;
};

export const checkOutOfSyncChaptersQueue = attachQueueErrorHandlers(
  new Queue('checkOutOfSyncChaptersQueue', {
    connection: getRedisConnectionOptions(),
    defaultJobOptions: {
      removeOnComplete: true,
    },
  }),
  'checkOutOfSyncChaptersQueue',
);
