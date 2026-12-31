import { Library, Manga, MangaSource, Prisma } from '@prisma/client';
import { Job, Queue, Worker } from 'bullmq';
import fs from 'fs/promises';
import path from 'path';
import { sanitizer } from '../../utils';
import { logger } from '../../utils/logging';
import { prisma } from '../db/client';
import {
  findMissingChapterFilesDetailed,
  getChaptersFromLocal,
  getChaptersFromRemote,
  getEffectiveMaxChapter,
  getMangaPath,
  normalizeShiftedChaptersInDir,
} from '../utils/mangal';
import { downloadQueue } from './download';
import { attachQueueErrorHandlers, getRedisConnectionOptions } from './redis';

const mangaWithLibraryAndMetadata = Prisma.validator<Prisma.MangaArgs>()({
  include: { library: true, metadata: true, sources: true },
});

export type MangaWithLibraryAndMetadata = Prisma.MangaGetPayload<typeof mangaWithLibraryAndMetadata>;

export interface MinimalMangaForSync {
  id: number;
  title: string;
  library: {
    path: string;
  };
}

const mangaForCheck = Prisma.validator<Prisma.MangaArgs>()({
  include: { library: true, sources: true },
});
export type MangaForCheck = Prisma.MangaGetPayload<typeof mangaForCheck>;

export const syncDbWithFiles = async (manga: MinimalMangaForSync) => {
  const mangaDir = getMangaPath(manga.library.path, manga.title);
  await normalizeShiftedChaptersInDir(mangaDir);

  const localChapters = await getChaptersFromLocal(mangaDir);
  const dbChapters = await prisma.chapter.findMany({
    where: {
      mangaId: manga.id,
    },
  });

  // Guard against deleting valid DB chapters when folder is empty or path mismatched
  if (localChapters.length === 0 && dbChapters.length > 0) {
    logger.warn(
      `[SyncDB] Disc reported 0 chapters for "${manga.title}" while DB has ${dbChapters.length}. Skipping delete to protect library integrity.`,
    );
    return;
  }

  const localChaptersSet = new Set(localChapters.map((c) => `${c.fileName}-${c.index}`));
  const dbOnlyChapters = dbChapters.filter(
    (dbChapter) => !localChaptersSet.has(`${dbChapter.fileName}-${dbChapter.index}`),
  );

  const dbChaptersSet = new Set(dbChapters.map((c) => `${c.fileName}-${c.index}`));
  const missingDbChapters = localChapters.filter(
    (localChapter) => !dbChaptersSet.has(`${localChapter.fileName}-${localChapter.index}`),
  );

  await prisma.$transaction([
    ...dbOnlyChapters.map((chapter) =>
      prisma.chapter.delete({
        where: {
          id: chapter.id,
        },
      }),
    ),
    prisma.chapter.createMany({
      data: missingDbChapters.map((chapter) => ({
        ...chapter,
        mangaId: manga.id,
      })),
      skipDuplicates: true,
    }),
  ]);
};

const checkChapters = async (manga: MangaForCheck) => {
  logger.info(`Checking for new chapters: ${manga.title}`);
  const mangaDir = getMangaPath(manga.library.path, manga.title);

  if (manga.source === 'NONE') {
    logger.info(`[SOURCELESS] Skipping remote chapter check for sourceless manga: ${manga.title}`);
    await syncDbWithFiles(manga);
    return;
  }

  // Determine sources to check: use the new 'sources' table or fallback to the legacy fields
  let sourcesToCheck =
    manga.sources.length > 0
      ? manga.sources.sort((a, b) => a.priority - b.priority)
      : [{ source: manga.source, title: manga.title }];

  const scraperCore = manga.scraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';

  // 1. Auto-swap sources if any alternative source has more chapters
  if (sourcesToCheck.length > 1) {
    let bestSource = sourcesToCheck[0];
    let maxChaptersCount = 0;

    for (const s of sourcesToCheck) {
      try {
        const chapters = await getChaptersFromRemote(s.source, s.title, scraperCore);
        const effectiveMax = getEffectiveMaxChapter(chapters);
        if (effectiveMax > maxChaptersCount) {
          maxChaptersCount = effectiveMax;
          bestSource = s;
        }
      } catch (err) {
        logger.error(`Failed to fetch chapters from remote source ${s.source} for ${manga.title}. err: ${err}`);
      }
    }

    if (bestSource && bestSource.source !== manga.source) {
      logger.info(
        `[AUTO-SWAP] Promoting source ${bestSource.source} (${maxChaptersCount} chapters) over ${manga.source} as primary for manga ${manga.title}`,
      );

      await prisma.manga.update({
        where: { id: manga.id },
        data: { source: bestSource.source },
      });

      const dbSources = await prisma.mangaSource.findMany({
        where: { mangaId: manga.id },
      });

      await prisma.$transaction(
        dbSources.map((ds) => {
          const priority = ds.source === bestSource.source ? 0 : 1;
          return prisma.mangaSource.update({
            where: { id: ds.id },
            data: { priority },
          });
        }),
      );

      // Update local variables and sort sourcesToCheck again
      manga.source = bestSource.source;
      if (manga.sources) {
        manga.sources = manga.sources.map((s) => ({
          ...s,
          priority: s.source === bestSource.source ? 0 : 1,
        }));
        sourcesToCheck = manga.sources.sort((a, b) => a.priority - b.priority);
      } else {
        sourcesToCheck = [{ source: bestSource.source, title: manga.title }];
      }
    }
  }

  await syncDbWithFiles(manga);

  // Check chapter threshold for planned mangas
  if (manga.minChaptersForDownload > 0) {
    try {
      const primarySource = sourcesToCheck[0];
      const remoteChapters = await getChaptersFromRemote(primarySource.source, primarySource.title, scraperCore);
      await prisma.manga.update({
        where: { id: manga.id },
        data: { remoteChaptersCount: remoteChapters.length },
      });
      if (remoteChapters.length < manga.minChaptersForDownload) {
        logger.info(
          `[SKIP-DOWNLOAD] ${manga.title} has ${remoteChapters.length} remote chapters. Threshold is ${manga.minChaptersForDownload}. Skipping.`,
        );
        return;
      }
    } catch (err) {
      logger.error(`Failed to verify chapter threshold for ${manga.title}. err: ${err}`);
    }
  }

  // Get local chapters to see what's missing
  await fs.mkdir(mangaDir, { recursive: true });
  const localChapters = (await fs.readdir(mangaDir)).filter((f: string) => path.extname(f) === '.cbz');
  const localChapterIndexList = localChapters
    .map((f: string) => {
      const indexRegexp = /.*?\[(\d+)\].*/;
      const match = indexRegexp.exec(f);
      return match ? parseInt(match[1]!, 10) - 1 : null;
    })
    .filter((i: number | null): i is number => i !== null);

  // Map of chapterIndex -> { source, sourceTitle }
  // Iterate sources in priority order (highest priority first) and deduplicate across sources
  // by canonical chapter token (e.g. "339" from "Series Title 339" vs "Chapter 339") so two sources
  // with shifted positional indices never queue the same chapter twice.
  const missingChaptersMap = new Map<number, { source: string; title: string }>();
  const claimedChapterTokens = new Set<string>();

  for (const s of sourcesToCheck) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const missingInThisSource = await findMissingChapterFilesDetailed(mangaDir, s.source, s.title, scraperCore);
      for (const item of missingInThisSource) {
        if (item.token && claimedChapterTokens.has(item.token)) {
          continue;
        }
        if (missingChaptersMap.has(item.index)) {
          continue;
        }
        if (item.token) {
          claimedChapterTokens.add(item.token);
        }
        missingChaptersMap.set(item.index, { source: s.source, title: s.title });
      }
    } catch (err) {
      logger.error(`Failed to check chapters for ${manga.title} on source ${s.source}. err: ${err}`);
    }
  }

  const missingIndices = Array.from(missingChaptersMap.keys());

  if (missingIndices.length === 0) {
    logger.info(`There are no missing chapter files for ${manga.title}`);
    return;
  }

  // Circuit Breaker: Filter out chapters that are currently paused in 24h cooldown
  let unpausedIndices = missingIndices;
  try {
    const now = new Date();
    const pausedDownloads = await prisma.failedDownload.findMany({
      where: {
        mangaId: manga.id,
        isPaused: true,
        OR: [{ pausedUntil: null }, { pausedUntil: { gt: now } }],
      },
      select: { chapterIndex: true, pausedUntil: true },
    });

    if (pausedDownloads.length > 0) {
      const pausedSet = new Set(pausedDownloads.map((p) => p.chapterIndex));
      unpausedIndices = missingIndices.filter((idx) => !pausedSet.has(idx));
      logger.info(
        `[CIRCUIT BREAKER] Skipping ${pausedDownloads.length} paused chapters for "${manga.title}" (under 24h cooldown). Remaining chapters to download: ${unpausedIndices.length}`,
      );
    }
  } catch (err) {
    logger.error(`[CIRCUIT BREAKER] Error checking paused downloads for ${manga.title}: ${err}`);
  }

  if (unpausedIndices.length === 0) {
    logger.info(
      `All ${missingIndices.length} missing chapters for "${manga.title}" are currently paused by Circuit Breaker. Skipping download queue.`,
    );
    return;
  }

  logger.info(`There are ${unpausedIndices.length} new chapters to download for ${manga.title}`);

  await Promise.all(
    unpausedIndices.map(async (chapterIndex) => {
      const job = await downloadQueue.getJob(`${sanitizer(manga.title)}_${chapterIndex}_download`);
      if (job) {
        await job.remove();
      }
    }),
  );

  await downloadQueue.addBulk(
    unpausedIndices.map((chapterIndex) => {
      const sourceInfo = missingChaptersMap.get(chapterIndex)!;
      return {
        opts: {
          jobId: `${sanitizer(manga.title)}_${chapterIndex}_download`,
        },
        name: `${sanitizer(manga.title)}_chapter#${chapterIndex}_download`,
        data: {
          mangaId: manga.id,
          chapterIndex,
          source: sourceInfo.source,
          sourceTitle: sourceInfo.title,
        },
      };
    }),
  );
};

export const checkChaptersQueue = attachQueueErrorHandlers(
  new Queue('checkChaptersQueue', {
    connection: getRedisConnectionOptions(),
  }),
  'checkChaptersQueue',
);

let checkChaptersWorkerInstance: Worker | null = null;

export const startCheckChaptersWorker = (): Worker => {
  if (checkChaptersWorkerInstance) return checkChaptersWorkerInstance;
  checkChaptersWorkerInstance = attachQueueErrorHandlers(
    new Worker(
      'checkChaptersQueue',
      async (job: Job) => {
        const { mangaId } = job.data;
        const mangaInDb = await prisma.manga.findUnique({
          include: { library: true, sources: true },
          where: { id: mangaId },
        });
        if (!mangaInDb) {
          logger.warn(`[checkChaptersWorker] Manga ${mangaId} no longer exists. Skipping check.`);
          return;
        }
        await checkChapters(mangaInDb as MangaForCheck);
        await job.updateProgress(100);
      },
      {
        concurrency: 5,
        lockDuration: 1000 * 60 * 5,
        lockRenewTime: 1000 * 15,
        connection: getRedisConnectionOptions(),
      },
    ),
    'checkChaptersWorker',
  );
  return checkChaptersWorkerInstance;
};

export const getJobIdFromTitle = (title: string) => `check_${sanitizer(title)}_chapters`;

export const removeJob = async (title: string) => {
  const jobId = getJobIdFromTitle(title);

  // Remove repeatable jobs
  const repeatableJobs = await checkChaptersQueue.getRepeatableJobs();
  const repeatableJob = repeatableJobs.find((j) => j.id === jobId || j.key.includes(jobId));
  if (repeatableJob) {
    await checkChaptersQueue.removeRepeatableByKey(repeatableJob.key);
  }

  // Also check for any orphaned delayed jobs
  const jobs = await checkChaptersQueue.getJobs(['delayed', 'waiting', 'active']);
  await Promise.all(
    (jobs || [])
      .filter((job) => job && (job.opts?.repeat?.jobId === jobId || job.id === jobId))
      .map(async (job) => {
        if (job?.id) {
          return checkChaptersQueue.remove(job.id).catch(() => {});
        }
        return null;
      }),
  );
};

export const schedule = async (
  manga: Pick<Manga, 'id' | 'title' | 'interval' | 'source'> & { library?: { path: string }; sources?: MangaSource[] },
  runImmediately: boolean,
) => {
  await removeJob(manga.title);

  if (runImmediately === true) {
    await checkChapters(manga as MangaForCheck);
  }

  if (manga.source === 'NONE' || manga.interval === 'never' || (manga as any).isAcceptedStandalone) {
    return;
  }
  const jobId = getJobIdFromTitle(manga.title);

  await checkChaptersQueue.add(
    jobId,
    {
      mangaId: manga.id,
    },
    {
      jobId,
      repeatJobKey: jobId,
      repeat: {
        pattern: manga.interval,
      },
    },
  );
};

export const scheduleAll = async () => {
  // 1. Clear all existing repeatable jobs in one go
  const repeatableJobs = await checkChaptersQueue.getRepeatableJobs();
  await Promise.all(repeatableJobs.map((job) => checkChaptersQueue.removeRepeatableByKey(job.key)));

  // 2. Clear any other jobs in the queue
  await checkChaptersQueue.drain();

  const mangaList = await prisma.manga.findMany({
    select: {
      id: true,
      title: true,
      interval: true,
      source: true,
      isAcceptedStandalone: true,
    },
  });

  // 3. Re-schedule everything
  await Promise.all(
    mangaList.map(async (manga) => {
      if (manga.interval === 'never' || manga.source === 'NONE' || manga.isAcceptedStandalone) {
        return;
      }
      const jobId = getJobIdFromTitle(manga.title);
      await checkChaptersQueue.add(
        jobId,
        { mangaId: manga.id },
        {
          jobId,
          repeatJobKey: jobId,
          repeat: { pattern: manga.interval },
        },
      );
    }),
  );
};
