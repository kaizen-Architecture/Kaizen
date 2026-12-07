import { Job, Queue, Worker } from 'bullmq';
import path from 'path';
import { sanitizer } from '../../utils';
import { prisma } from '../db/client';
import { removeChapter } from '../utils/mangal';
import { schedule } from './checkChapters';
import { attachQueueErrorHandlers, getRedisConnectionOptions } from './redis';

export interface IFixOutOfSyncChaptersWorkerData {
  mangaId: number;
}

let fixOutOfSyncChaptersWorkerInstance: Worker | null = null;

export const startFixOutOfSyncChaptersWorker = (): Worker => {
  if (fixOutOfSyncChaptersWorkerInstance) return fixOutOfSyncChaptersWorkerInstance;
  fixOutOfSyncChaptersWorkerInstance = new Worker(
    'fixOutOfSyncChaptersQueue',
    async (job: Job) => {
      const { mangaId }: IFixOutOfSyncChaptersWorkerData = job.data;
      try {
        const mangaInDb = await prisma.manga.findUnique({
          include: { library: true, outOfSyncChapters: true, chapters: true, metadata: true, sources: true },
          where: { id: mangaId },
        });
        if (!mangaInDb) {
          job.log(`[fixOutOfSyncChaptersWorker] Manga ${mangaId} not found in DB.`);
          return;
        }
        const mangaPath = path.resolve(mangaInDb.library.path, sanitizer(mangaInDb.title));

        await Promise.all(
          mangaInDb.outOfSyncChapters.map(async (outOfSyncChapter) => {
            const chapter = mangaInDb.chapters.find((curr) => curr.id === outOfSyncChapter.id);
            if (!chapter) {
              return;
            }
            await removeChapter(mangaPath, chapter.fileName);
            await prisma.outOfSyncChapter.delete({ where: { id: outOfSyncChapter.id } });
            await prisma.chapter.delete({ where: { id: outOfSyncChapter.id } });
          }),
        );

        await schedule(mangaInDb, true);
        await job.updateProgress(100);
      } catch (err) {
        await job.log(`${err}`);
        throw err;
      }
    },
    {
      connection: getRedisConnectionOptions(),
      concurrency: 1,
      lockDuration: 1000 * 60 * 5,
      lockRenewTime: 1000 * 15,
    },
  );
  attachQueueErrorHandlers(fixOutOfSyncChaptersWorkerInstance, 'fixOutOfSyncChaptersWorker');
  return fixOutOfSyncChaptersWorkerInstance;
};

export const fixOutOfSyncChaptersQueue = attachQueueErrorHandlers(
  new Queue('fixOutOfSyncChaptersQueue', {
    connection: getRedisConnectionOptions(),
    defaultJobOptions: {
      removeOnComplete: true,
    },
  }),
  'fixOutOfSyncChaptersQueue',
);
