import { Prisma } from '@prisma/client';
import { TRPCError } from '@trpc/server';
import { nanoid } from 'nanoid';
import path from 'path';
import { z } from 'zod';
import fs from 'fs';
import { isCronValid, sanitizer } from '../../../utils';
import { logger } from '../../../utils/logging';
import { checkChaptersQueue, removeJob, schedule, syncDbWithFiles } from '../../queue/checkChapters';
import { checkOutOfSyncChaptersQueue } from '../../queue/checkOutOfSyncChapters';
import { downloadQueue, getDownloadWorker, removeDownloadJobs } from '../../queue/download';
import { fixOutOfSyncChaptersQueue } from '../../queue/fixOutOfSyncChapters';
import { scheduleUpdateMetadata } from '../../queue/updateMetadata';
import { triggerStatusAuditNow } from '../../queue/refreshMangaStatus';
import { scanLibrary } from '../../utils/integration';
import { refreshMetadata as refreshKavita } from '../../utils/integration/kavita';
import { refreshMetadata as refreshKomga } from '../../utils/integration/komga';
import {
  bindTitleToAnilistId,
  clearCache,
  clearMangalCache,
  getAvailableSources,
  getChaptersFromRemote,
  getEffectiveMaxChapter,
  getMangaDetail,
  getMangaMetadata,
  getMangaPath,
  mangalExec,
  removeManga,
  ScraperCore,
  search,
} from '../../utils/mangal';
import {
  cancelBetterSourceScan,
  cancelMangaBetterSourceScan,
  getBetterSourceScanStatus,
  getMangaBetterSourceScanStatus,
  startBetterSourceScan,
  startMangaBetterSourceScan,
} from '../../utils/better-source-scan';
import { t } from '../trpc';

const mangaWithLibraryAndChapters = Prisma.validator<Prisma.MangaArgs>()({
  include: { library: true, chapters: true, sources: true },
});

export type MangaWithLibraryAndChapters = Prisma.MangaGetPayload<typeof mangaWithLibraryAndChapters>;

let staggerProgress = {
  title: '',
  current: 0,
  total: 0,
};

let cachedFailedSourceNames: Set<string> | null = null;
let cachedActiveSourceNames: Set<string> | null = null;
let lastSourceCheck = 0;
const SOURCE_CACHE_TTL = 30 * 1000; // 30 seconds

export const mangaRouter = t.router({
  query: t.procedure.query(async ({ ctx }) => {
    // Obtener nombres de las fuentes fallidas y activas en el sistema
    let failedSourceNames = new Set<string>();
    let activeSourceNames = new Set<string>();

    if (
      cachedFailedSourceNames &&
      cachedActiveSourceNames &&
      Date.now() - lastSourceCheck < SOURCE_CACHE_TTL
    ) {
      failedSourceNames = cachedFailedSourceNames;
      activeSourceNames = cachedActiveSourceNames;
    } else {
      try {
        const [{ stdout: sourcesPath }, availableSources] = await Promise.all([
          mangalExec(['where', '-s']),
          getAvailableSources(),
        ]);
        const cleanPath = sourcesPath.trim();
        const failedPath = path.join(cleanPath, 'disabled', 'failed');
        const [activeFiles, failedFiles] = await Promise.all([
          fs.promises.readdir(cleanPath).catch(() => []),
          fs.promises.readdir(failedPath).catch(() => []),
        ]);
        // Include both Mangal built-in scrapers (e.g. Mangadex, Manganelo, Manganato, Mangapill)
        // returned by `mangal sources list -r` and active custom `.lua` scrapers on disk.
        activeSourceNames = new Set([
          ...availableSources,
          ...activeFiles.filter((f) => f.endsWith('.lua')).map((f) => f.replace('.lua', '')),
        ]);
        failedSourceNames = new Set(
          failedFiles.filter((f) => f.endsWith('.lua')).map((f) => f.replace('.lua', '')),
        );
        cachedActiveSourceNames = activeSourceNames;
        cachedFailedSourceNames = failedSourceNames;
        lastSourceCheck = Date.now();
      } catch (err) {
        logger.error(`Error reading sources: ${err}`);
      }
    }

    const mangas = await ctx.prisma.manga.findMany({
      include: {
        metadata: {
          select: {
            cover: true,
            status: true,
            synonyms: true,
          },
        },
        sources: true,
        library: true,
        chapters: {
          where: {
            metadataInjected: false,
          },
          take: 1,
          select: {
            id: true,
          },
        },
        _count: {
          select: { chapters: true, outOfSyncChapters: true },
        },
      },
    });

    const readCounts = await ctx.prisma.chapter.groupBy({
      by: ['mangaId'],
      where: {
        isRead: true,
      },
      _count: {
        id: true,
      },
    });

    const readCountMap = new Map(readCounts.map((c) => [c.mangaId, c._count.id]));

    return mangas.map((manga) => {
      const readCount = readCountMap.get(manga.id) || 0;
      const totalCount = manga._count.chapters;
      const isSourceFailed = failedSourceNames.has(manga.source);
      const isSourceMissing =
        manga.source !== 'NONE' && !activeSourceNames.has(manga.source) && !isSourceFailed;
      const hasAnyActiveSource =
        (manga.source !== 'NONE' && activeSourceNames.has(manga.source)) ||
        manga.sources.some((s) => activeSourceNames.has(s.source));

      const statusUpper = (manga.metadata?.status || '').toUpperCase();
      const isCompleted = statusUpper === 'FINISHED' || statusUpper === 'COMPLETED';
      const isAcceptedStandalone = Boolean((manga as any).isAcceptedStandalone);
      const isOrphaned =
        !isCompleted &&
        !isAcceptedStandalone &&
        !hasAnyActiveSource &&
        (manga.source === 'NONE' || isSourceMissing || isSourceFailed);

      return {
        ...manga,
        readChaptersCount: readCount,
        isFullyRead: totalCount > 0 && readCount === totalCount,
        isCompleted,
        isAcceptedStandalone,
        isSourceFailed,
        isSourceMissing,
        isOrphaned,
      };
    });
  }),
  scanLibrary: t.procedure.mutation(async () => {
    await scanLibrary();
  }),
  bringYourLibrary: t.procedure.mutation(async ({ ctx }) => {
    const library = await ctx.prisma.library.findFirst();
    if (!library) {
      throw new TRPCError({
        code: 'PRECONDITION_FAILED',
        message: 'No library is configured. Please configure a library in Settings first.',
      });
    }

    let folders: string[] = [];
    try {
      const dirContents = await fs.promises.readdir(library.path, { withFileTypes: true });
      folders = dirContents
        .filter((dirent) => dirent.isDirectory() && !dirent.name.startsWith('.'))
        .map((dirent) => dirent.name);
    } catch (err) {
      logger.error(`bringYourLibrary: Failed to read library path ${library.path}. err: ${err}`);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: `Failed to read library folder: ${err instanceof Error ? err.message : String(err)}`,
      });
    }

    const existingMangas = await ctx.prisma.manga.findMany({
      where: { libraryId: library.id },
      select: { title: true },
    });

    const trackedSanitized = new Set(
      existingMangas.map((m) => sanitizer(m.title).toLowerCase())
    );

    const importedMangas: string[] = [];

    // Import folders one by one
    for (const folderName of folders) {
      const sanitizedFolder = sanitizer(folderName).toLowerCase();
      if (trackedSanitized.has(sanitizedFolder)) {
        continue;
      }

      // Found untracked folder!
      try {
        const manga = await ctx.prisma.manga.create({
          include: { library: true, metadata: true, sources: true },
          data: {
            title: folderName,
            source: 'NONE',
            library: {
              connect: {
                id: library.id,
              },
            },
            interval: 'never',
            minChaptersForDownload: 0,
            remoteChaptersCount: 0,
            metadata: {
              create: {
                cover: '/cover-not-found.jpg',
                status: 'UNKNOWN',
                summary: 'Manga imported from local library folder.',
              },
            },
          },
        });

        // Sync its local chapters
        await syncDbWithFiles(manga);

        importedMangas.push(folderName);
        logger.info(`bringYourLibrary: Successfully imported local manga folder: ${folderName}`);
      } catch (importErr) {
        logger.error(`bringYourLibrary: Failed to import folder ${folderName}. err: ${importErr}`);
      }
    }

    return {
      count: importedMangas.length,
      imported: importedMangas,
    };
  }),
  failedIntegrations: t.procedure.query(async ({ ctx }) => {
    return ctx.prisma.chapter.findMany({
      where: { metadataFailed: true },
      select: {
        id: true,
        index: true,
        fileName: true,
        metadataError: true,
        createdAt: true,
        manga: {
          select: {
            title: true,
            source: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }),
  retryFailedIntegration: t.procedure.input(z.object({ chapterId: z.number() })).mutation(async ({ input, ctx }) => {
    await ctx.prisma.chapter.update({
      where: { id: input.chapterId },
      data: {
        metadataFailed: false,
        metadataError: null,
      },
    });
    const { injectMetadata } = await import('../../utils/integration/kavita');
    await injectMetadata(input.chapterId);
  }),
  retryAllFailedIntegrations: t.procedure.mutation(async ({ ctx }) => {
    const failedChapters = await ctx.prisma.chapter.findMany({
      where: { metadataFailed: true },
      select: { id: true },
    });

    if (failedChapters.length > 0) {
      await ctx.prisma.chapter.updateMany({
        where: { id: { in: failedChapters.map((c) => c.id) } },
        data: {
          metadataFailed: false,
          metadataError: null,
        },
      });

      const { integrationQueue } = await import('../../queue/integration');
      await integrationQueue.add('run_integrations', null);
    }
  }),
  sources: t.procedure.query(async () => {
    return getAvailableSources();
  }),
  getSchedules: t.procedure.query(async ({ ctx }) => {
    return ctx.prisma.manga.findMany({
      select: {
        id: true,
        title: true,
        interval: true,
        source: true,
        metadata: {
          select: {
            cover: true,
            status: true,
          },
        },
        isLocked: true,
      },
      orderBy: { title: 'asc' },
    });
  }),
  sync: t.procedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const { id } = input;
    await checkChaptersQueue.add(nanoid(), { mangaId: id });
  }),
  syncAll: t.procedure.input(z.object({ source: z.string().nullish() }).optional()).mutation(async ({ input, ctx }) => {
    const source = input?.source;
    const allMangas = await ctx.prisma.manga.findMany({
      where: source ? { source } : undefined,
      select: { id: true },
    });
    await checkChaptersQueue.addBulk(
      allMangas.map((m) => ({
        opts: {
          jobId: nanoid(),
        },
        data: { mangaId: m.id },
        name: nanoid(),
      })),
    );
  }),
  bind: t.procedure
    .input(
      z.object({
        title: z.string().trim().min(1),
        anilistId: z.string().trim().min(1),
      }),
    )
    .mutation(async ({ input }) => {
      const { title, anilistId } = input;
      await bindTitleToAnilistId(title, anilistId);
    }),
  detail: t.procedure
    .input(
      z.object({
        source: z.string().trim().min(1),
        title: z.string().trim().min(1),
      }),
    )
    .query(async ({ input }) => {
      const { title, source } = input;
      return getMangaDetail(source, title);
    }),
  get: t.procedure
    .input(
      z.object({
        id: z.number(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { id } = input;
      return ctx.prisma.manga.findUniqueOrThrow({
        include: {
          chapters: {
            select: {
              id: true,
              index: true,
              createdAt: true,
              fileName: true,
              size: true,
              source: true,
              isRead: true,
              lastReadAt: true,
              lastReadPage: true,
              favoritePages: true,
            },
            orderBy: {
              index: 'desc',
            },
          },
          library: true,
          metadata: true,
          outOfSyncChapters: {
            select: {
              id: true,
            },
          },
          sources: {
            orderBy: {
              priority: 'asc',
            },
          },
        },
        where: { id },
      });
    }),
  updateMinChapters: t.procedure
    .input(
      z.object({
        id: z.number(),
        minChapters: z.number(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, minChapters } = input;
      const manga = await ctx.prisma.manga.update({
        where: { id },
        data: { minChaptersForDownload: minChapters },
      });
      // Re-schedule the manga when threshold changes
      const fullManga = await ctx.prisma.manga.findUniqueOrThrow({
        include: { library: true, sources: true },
        where: { id },
      });
      await schedule(fullManga, true);
      return manga;
    }),
  updateLastReadPage: t.procedure
    .input(
      z.object({
        id: z.number(),
        page: z.number(),
        isRead: z.boolean().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, page, isRead } = input;
      const previous = isRead
        ? await ctx.prisma.chapter.findUnique({ where: { id }, select: { isRead: true } })
        : null;
      const updated = await ctx.prisma.chapter.update({
        where: { id },
        data: {
          lastReadPage: page,
          lastReadAt: new Date(),
          isRead: isRead !== undefined ? isRead : undefined,
        },
      });

      if (isRead === true && !previous?.isRead) {
        const userId = (ctx as any).session?.user?.id;
        import('../../utils/integration/anilist')
          .then(({ scrobbleChapterToAniList }) => scrobbleChapterToAniList(updated.mangaId, updated.index, userId))
          .catch(() => {});
      }

      return updated;
    }),
  bookmarkedChapters: t.procedure.query(async ({ ctx }) => {
    return ctx.prisma.chapter.findMany({
      where: {
        NOT: {
          favoritePages: {
            equals: [],
          },
        },
      },
      include: {
        manga: {
          include: {
            metadata: {
              select: {
                cover: true,
              },
            },
          },
        },
      },
      orderBy: {
        lastReadAt: 'desc',
      },
    });
  }),
  toggleChapterFavorite: t.procedure
    .input(z.object({ id: z.number(), isFavorite: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { id, isFavorite } = input;
      return ctx.prisma.chapter.update({
        where: { id },
        data: { isFavorite },
      });
    }),
  toggleMangaFavorite: t.procedure
    .input(z.object({ id: z.number(), isFavorite: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { id, isFavorite } = input;
      return ctx.prisma.manga.update({
        where: { id },
        data: { isFavorite },
      });
    }),
  toggleChapterRead: t.procedure
    .input(z.object({ id: z.number(), isRead: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { id, isRead } = input;
      const updated = await ctx.prisma.chapter.update({
        where: { id },
        data: {
          isRead,
          lastReadAt: isRead ? new Date() : null,
        },
      });

      if (isRead) {
        const userId = (ctx as any).session?.user?.id;
        import('../../utils/integration/anilist')
          .then(({ scrobbleChapterToAniList }) => scrobbleChapterToAniList(updated.mangaId, updated.index, userId))
          .catch(() => {});
      }

      return updated;
    }),
  toggleMangaRead: t.procedure
    .input(z.object({ id: z.number(), isRead: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { id, isRead } = input;
      return ctx.prisma.chapter.updateMany({
        where: { mangaId: id },
        data: {
          isRead,
          lastReadAt: isRead ? new Date() : null,
        },
      });
    }),
  toggleChaptersRead: t.procedure
    .input(z.object({ mangaId: z.number(), chapterIds: z.array(z.number()).min(1), isRead: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { mangaId, chapterIds, isRead } = input;
      return ctx.prisma.chapter.updateMany({
        where: { mangaId, id: { in: chapterIds } },
        data: {
          isRead,
          lastReadAt: isRead ? new Date() : null,
        },
      });
    }),
  search: t.procedure
    .input(
      z.object({
        keyword: z.string().trim().min(1),
        source: z.union([z.string().trim().min(1), z.array(z.string().trim().min(1))]),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { keyword, source } = input;
      try {
        const settings = await ctx.prisma.settings.findFirst({ select: { defaultScraperCore: true } });
        const defaultCore: ScraperCore = settings?.defaultScraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';
        const { result } = await search(source, keyword, defaultCore);
        return (result || [])
          .map((m) => ({
            status: m.mangal?.metadata?.status,
            title: m.mangal?.name,
            source: m.source,
            chapters:
              getEffectiveMaxChapter(m.mangal?.chapters || []) ||
              m.mangal?.metadata?.chapters ||
              m.mangal?.chapters?.length ||
              0,
            cover:
              m.mangal?.metadata?.cover?.extraLarge ||
              m.mangal?.metadata?.cover?.large ||
              m.mangal?.metadata?.cover?.medium,
          }))
          .filter((m) => !!m.title);
      } catch (err: any) {
        logger.error(`Failed to search manga on source ${JSON.stringify(source)}. err: ${err?.message || err}`);
        return [];
      }
    }),
  remove: t.procedure
    .input(
      z.object({
        id: z.number(),
        shouldRemoveFiles: z.boolean(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, shouldRemoveFiles } = input;
      const activeDownloadWorker = getDownloadWorker();
      await downloadQueue.pause();
      if (activeDownloadWorker) {
        await activeDownloadWorker.pause(true);
      }
      try {
        const removed = await ctx.prisma.manga.delete({
          include: {
            library: true,
            chapters: true,
          },
          where: {
            id,
          },
        });
        await ctx.prisma.metadata.delete({
          where: {
            id: removed.metadataId,
          },
        });
        await removeJob(removed.title);
        await removeDownloadJobs(removed);
        if (shouldRemoveFiles === true) {
          const mangaPath = path.resolve(removed.library.path, sanitizer(removed.title));
          await removeManga(mangaPath);
          await scanLibrary();
        }
      } finally {
        await downloadQueue.resume();
        if (activeDownloadWorker) {
          activeDownloadWorker.resume();
        }
      }
    }),
  add: t.procedure
    .input(
      z.object({
        source: z.union([
          z.string().trim().min(1),
          z
            .array(
              z.object({
                source: z.string().trim().min(1),
                title: z.string().trim().min(1),
              }),
            )
            .min(1),
        ]),
        title: z.string().trim().min(1),
        interval: z
          .string()
          .trim()
          .min(1)
          .refine((value) => isCronValid(value), {
            message: 'Invalid interval',
          }),
        minChapters: z.number().min(0).optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { source, title, interval, minChapters } = input;
      const actualSources = Array.isArray(source) ? source : [{ source, title }];
      const uniqueSources = actualSources.filter((v, i, a) => a.findIndex((t) => t.source === v.source) === i);
      const primarySource = uniqueSources[0]!;

      const settings = await ctx.prisma.settings.findFirst({ select: { defaultScraperCore: true } });
      const defaultCore: ScraperCore = settings?.defaultScraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';
      const mangaDetail = await getMangaDetail(primarySource.source, primarySource.title, defaultCore);
      const library = await ctx.prisma.library.findFirst();
      if (!mangaDetail || !library) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Cannot find the ${title}.`,
        });
      }
      const result = await ctx.prisma.manga.findFirst({
        where: {
          title,
        },
      });
      if (result) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: `${title} already exists in the library.`,
        });
      }

      if (mangaDetail.name !== title && mangaDetail.name !== primarySource.title) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `${title} does not match the found manga.`,
        });
      }

      const manga = await ctx.prisma.manga.create({
        include: {
          library: true,
          metadata: true,
          sources: true,
        },
        data: {
          source: primarySource.source,
          title: mangaDetail.name,
          library: {
            connect: {
              id: library.id,
            },
          },
          interval,
          scraperCore: defaultCore,
          minChaptersForDownload: minChapters || 0,
          remoteChaptersCount: mangaDetail.chapters?.length || 0,
          sources: {
            create: uniqueSources.map((s, idx) => ({
              source: s.source,
              title: s.title,
              priority: idx,
            })),
          },
          metadata: {
            create: {
              cover:
                mangaDetail.metadata.cover?.extraLarge ||
                mangaDetail.metadata.cover?.large ||
                mangaDetail.metadata.cover?.medium,
              authors: mangaDetail.metadata.staff?.story ? [...mangaDetail.metadata.staff.story] : [],
              characters: mangaDetail.metadata.characters ? [...mangaDetail.metadata.characters] : [],
              genres: mangaDetail.metadata.genres ? [...mangaDetail.metadata.genres] : [],
              startDate: mangaDetail.metadata.startDate
                ? new Date(
                    mangaDetail.metadata.startDate.year,
                    mangaDetail.metadata.startDate.month,
                    mangaDetail.metadata.startDate.day,
                  )
                : undefined,
              endDate: mangaDetail.metadata.endDate
                ? new Date(
                    mangaDetail.metadata.endDate.year,
                    mangaDetail.metadata.endDate.month,
                    mangaDetail.metadata.endDate.day,
                  )
                : undefined,
              status: mangaDetail.metadata.status,
              summary: mangaDetail.metadata.summary,
              synonyms: mangaDetail.metadata.synonyms ? [...mangaDetail.metadata.synonyms] : [],
              tags: mangaDetail.metadata.tags ? [...mangaDetail.metadata.tags] : [],
              urls: mangaDetail.metadata.urls ? [...mangaDetail.metadata.urls] : [],
            },
          },
        },
      });

      schedule(manga, true);

      return manga;
    }),
  update: t.procedure
    .input(
      z.object({
        id: z.number(),
        interval: z
          .string()
          .trim()
          .min(1)
          .refine((value) => isCronValid(value), {
            message: 'Invalid interval',
          }),
        anilistId: z.string().nullish(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, interval, anilistId } = input;
      const mangaInDb = await ctx.prisma.manga.findUniqueOrThrow({
        include: {
          library: true,
        },
        where: { id },
      });

      if (anilistId) {
        await bindTitleToAnilistId(mangaInDb.title, anilistId);
        await scheduleUpdateMetadata(mangaInDb.library.path, mangaInDb.title);
      }

      const mangaDetail = await getMangaDetail(mangaInDb.source, mangaInDb.title);
      if (!mangaDetail) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Cannot find the metadata for ${mangaInDb.title}.`,
        });
      }

      await ctx.prisma.metadata.update({
        where: {
          id: mangaInDb.metadataId,
        },
        data: {
          cover:
            mangaDetail.metadata.cover?.extraLarge ||
            mangaDetail.metadata.cover?.large ||
            mangaDetail.metadata.cover?.medium,
          authors: mangaDetail.metadata.staff?.story ? [...mangaDetail.metadata.staff.story] : [],
          characters: mangaDetail.metadata.characters,
          genres: mangaDetail.metadata.genres,
          startDate: mangaDetail.metadata.startDate
            ? new Date(
                mangaDetail.metadata.startDate.year,
                mangaDetail.metadata.startDate.month,
                mangaDetail.metadata.startDate.day,
              )
            : undefined,
          endDate: mangaDetail.metadata.endDate
            ? new Date(
                mangaDetail.metadata.endDate.year,
                mangaDetail.metadata.endDate.month,
                mangaDetail.metadata.endDate.day,
              )
            : undefined,
          status: mangaDetail.metadata.status,
          summary: mangaDetail.metadata.summary,
          synonyms: mangaDetail.metadata.synonyms,
          tags: mangaDetail.metadata.tags,
          urls: mangaDetail.metadata.urls,
        },
      });

      if (interval !== mangaInDb.interval) {
        const updatedManga = await ctx.prisma.manga.update({
          include: { library: true, metadata: true, sources: true },
          where: { id },
          data: {
            interval,
          },
        });
        await schedule(updatedManga, false);
      }

      return ctx.prisma.manga.findUniqueOrThrow({
        include: { metadata: true, library: true, sources: true },
        where: { id },
      });
    }),
  history: t.procedure.query(async ({ ctx }) => {
    return ctx.prisma.chapter.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
      include: {
        manga: {
          select: {
            id: true,
            title: true,
            metadata: {
              select: {
                cover: true,
              },
            },
          },
        },
      },
    });
  }),
  activityHistory: t.procedure.query(async ({ ctx }) => {
    // Get chapter counts grouped by day for the last 14 days
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const chapters = await ctx.prisma.chapter.findMany({
      where: {
        createdAt: {
          gte: fourteenDaysAgo,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Group by date string (YYYY-MM-DD)
    const grouped: Record<string, number> = {};
    chapters.forEach((chapter) => {
      const dateKey = chapter.createdAt.toISOString().split('T')[0];
      grouped[dateKey] = (grouped[dateKey] || 0) + 1;
    });

    // Fill in missing days with 0
    const result = [];
    for (let i = 13; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split('T')[0];
      result.push({
        date: key,
        // Short label like "Apr 30"
        label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: grouped[key] || 0,
      });
    }

    return result;
  }),
  activity: t.procedure.query(async ({ ctx }) => {
    const outOfSyncCount = await ctx.prisma.manga.count({
      where: {
        outOfSyncChapters: {
          some: {},
        },
      },
    });
    const [bullCompleted, dbChapterCount] = await Promise.all([
      downloadQueue.getCompletedCount(),
      ctx.prisma.chapter.count(),
    ]);
    const completedCount = Math.max(bullCompleted, dbChapterCount);

    return {
      active: await downloadQueue.getActiveCount(),
      queued: await downloadQueue.getWaitingCount(),
      scheduled: await checkChaptersQueue.getDelayedCount(),
      failed: await downloadQueue.getFailedCount(),
      completed: completedCount,
      outOfSync: outOfSyncCount,
    };
  }),
  refreshMetaData: t.procedure
    .input(
      z.object({
        id: z.number(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id } = input;
      const mangaInDb = await ctx.prisma.manga.findUniqueOrThrow({
        include: { library: true, metadata: true, sources: true },
        where: { id },
      });
      const metadata = await getMangaMetadata(mangaInDb.source, mangaInDb.title);
      if (!metadata) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Cannot find the metadata for ${mangaInDb.title}.`,
        });
      }
      await ctx.prisma.metadata.update({
        where: {
          id: mangaInDb.metadataId,
        },
        data: {
          cover: metadata.cover?.extraLarge || metadata.cover?.large || metadata.cover?.medium,
          authors: metadata.staff?.story ? [...metadata.staff.story] : [],
          characters: metadata.characters,
          genres: metadata.genres,
          startDate: metadata.startDate
            ? new Date(metadata.startDate.year, metadata.startDate.month, metadata.startDate.day)
            : undefined,
          endDate: metadata.endDate
            ? new Date(metadata.endDate.year, metadata.endDate.month, metadata.endDate.day)
            : undefined,
          status: metadata.status,
          summary: metadata.summary,
          synonyms: metadata.synonyms,
          tags: metadata.tags,
          urls: metadata.urls,
        },
      });
      await scheduleUpdateMetadata(mangaInDb.library.path, mangaInDb.title);

      return ctx.prisma.manga.findUniqueOrThrow({ include: { metadata: true, library: true }, where: { id } });
    }),
  refreshAllMetadata: t.procedure.mutation(async ({ ctx }) => {
    // Find all manga with missing cover or summary
    const allManga = await ctx.prisma.manga.findMany({
      include: { metadata: true, library: true, sources: true },
    });

    const needsRefresh = allManga.filter((m) => !m.metadata?.cover || !m.metadata?.summary);

    let updated = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const manga of needsRefresh) {
      try {
        const metadata = await getMangaMetadata(manga.source, manga.title);
        if (!metadata) {
          skipped += 1;
          continue;
        }
        await ctx.prisma.metadata.update({
          where: { id: manga.metadataId },
          data: {
            cover:
              metadata.cover?.extraLarge || metadata.cover?.large || metadata.cover?.medium || manga.metadata?.cover,
            authors: metadata.staff?.story ? [...metadata.staff.story] : undefined,
            genres: metadata.genres || undefined,
            status: metadata.status || undefined,
            summary: metadata.summary || undefined,
            tags: metadata.tags || undefined,
            urls: metadata.urls || undefined,
          },
        });
        updated += 1;
        // Small delay to prevent rate-limiting/heavy load during bulk process
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (err) {
        logger.error(`refreshAllMetadata: failed for ${manga.title}: ${err}`);
        errors.push(manga.title);
      }
    }

    logger.info(`refreshAllMetadata: ${updated} updated, ${skipped} skipped, ${errors.length} errors`);
    return { total: needsRefresh.length, updated, skipped, errors };
  }),
  updateManualMetadata: t.procedure
    .input(
      z.object({
        id: z.number(),
        cover: z.string().optional(),
        summary: z.string().optional(),
        status: z.string().optional(),
        genres: z.array(z.string()).optional(),
        authors: z.array(z.string()).optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, cover, summary, status, genres, authors } = input;
      const mangaInDb = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id },
        include: { library: true },
      });
      await ctx.prisma.metadata.update({
        where: { id: mangaInDb.metadataId },
        data: {
          cover: cover !== undefined ? cover : undefined,
          summary: summary !== undefined ? summary : undefined,
          status: status !== undefined ? status : undefined,
          genres: genres !== undefined ? genres : undefined,
          authors: authors !== undefined ? authors : undefined,
        },
      });

      if (cover) {
        try {
          const mangaDir = getMangaPath(mangaInDb.library.path, mangaInDb.title);
          await fs.promises.mkdir(mangaDir, { recursive: true });

          if (cover.startsWith('data:image/')) {
            const parts = cover.split(',');
            if (parts.length >= 2) {
              const buffer = Buffer.from(parts[1], 'base64');
              await fs.promises.writeFile(path.join(mangaDir, 'cover.jpg'), buffer);
              logger.info(`updateManualMetadata: saved uploaded base64 cover.jpg locally for ${mangaInDb.title}`);
            }
          } else if (cover.startsWith('http')) {
            const coverRes = await fetch(cover);
            if (coverRes.ok) {
              const buffer = Buffer.from(await coverRes.arrayBuffer());
              await fs.promises.writeFile(path.join(mangaDir, 'cover.jpg'), buffer);
              logger.info(`updateManualMetadata: saved cover.jpg locally for ${mangaInDb.title}`);
            }
          }
        } catch (err) {
          logger.error(`updateManualMetadata: failed to save cover image locally for ${mangaInDb.title}: ${err}`);
        }
      }

      // Notify Komga / Kavita integrations asynchronously
      refreshKavita(mangaInDb.title).catch((err) =>
        logger.error(`updateManualMetadata: refreshKavita failed for ${mangaInDb.title}: ${err}`),
      );
      refreshKomga(mangaInDb.title).catch((err) =>
        logger.error(`updateManualMetadata: refreshKomga failed for ${mangaInDb.title}: ${err}`),
      );

      return ctx.prisma.manga.findUniqueOrThrow({ include: { metadata: true, library: true }, where: { id } });
    }),
  checkOutOfSyncChapters: t.procedure

    .input(
      z.object({
        id: z.number().nullish(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const inProgressCount = (
        await Promise.all([
          checkOutOfSyncChaptersQueue.getActiveCount(),
          checkOutOfSyncChaptersQueue.getWaitingCount(),
          fixOutOfSyncChaptersQueue.getActiveCount(),
          fixOutOfSyncChaptersQueue.getWaitingCount(),
        ])
      ).reduce((acc, curr) => acc + curr, 0);
      if (inProgressCount > 0) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'There is another active job running. Please wait until it finishes',
        });
      }
      const { id } = input;
      await clearCache();
      if (id) {
        await checkOutOfSyncChaptersQueue.add(nanoid(), { mangaId: id });
      } else {
        const allMangas = await ctx.prisma.manga.findMany({ select: { id: true } });
        await checkOutOfSyncChaptersQueue.addBulk(
          allMangas.map((m) => ({
            opts: {
              jobId: nanoid(),
            },
            data: { mangaId: m.id },
            name: nanoid(),
          })),
        );
      }
    }),
  fixOutOfSyncChapters: t.procedure
    .input(
      z.object({
        id: z.number().nullish(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const inProgressCount = (
        await Promise.all([
          checkOutOfSyncChaptersQueue.getActiveCount(),
          checkOutOfSyncChaptersQueue.getWaitingCount(),
          fixOutOfSyncChaptersQueue.getActiveCount(),
          fixOutOfSyncChaptersQueue.getWaitingCount(),
        ])
      ).reduce((acc, curr) => acc + curr, 0);
      if (inProgressCount > 0) {
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: 'There is another active job running. Please wait until it finishes',
        });
      }
      const { id } = input;
      if (id) {
        await fixOutOfSyncChaptersQueue.add(nanoid(), { mangaId: id });
      } else {
        const allMangas = await ctx.prisma.manga.findMany({ select: { id: true } });
        await fixOutOfSyncChaptersQueue.addBulk(
          allMangas.map((m) => ({
            opts: {
              jobId: nanoid(),
            },
            data: { mangaId: m.id },
            name: nanoid(),
          })),
        );
      }
    }),
  getSources: t.procedure
    .input(
      z.object({
        id: z.number(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const { id } = input;
      return ctx.prisma.mangaSource.findMany({
        where: { mangaId: id },
        orderBy: { priority: 'asc' },
      });
    }),
  addSource: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        source: z.string().trim().min(1),
        title: z.string().trim().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { mangaId, source, title } = input;
      logger.info(`Adding source ${source} to manga ${mangaId} with title ${title}`);

      try {
        const mangaDetail = await getMangaDetail(source, title);
        if (!mangaDetail) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: `Cannot find the ${title} on ${source}.`,
          });
        }

        const existingSource = await ctx.prisma.mangaSource.findUnique({
          where: {
            mangaId_source: {
              mangaId: Number(mangaId),
              source,
            },
          },
        });

        if (existingSource) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: `Source ${source} already exists for this manga.`,
          });
        }

        const lastSource = await ctx.prisma.mangaSource.findFirst({
          where: { mangaId: Number(mangaId) },
          orderBy: { priority: 'desc' },
        });

        const newSource = await ctx.prisma.mangaSource.create({
          data: {
            mangaId: Number(mangaId),
            source,
            title,
            priority: lastSource ? lastSource.priority + 1 : 0,
          },
        });

        const manga = await ctx.prisma.manga.findUniqueOrThrow({
          where: { id: Number(mangaId) },
        });

        if (manga.source === 'NONE') {
          logger.info(`Promoting source ${source} as primary for sourceless manga ${manga.title}`);
          await ctx.prisma.manga.update({
            where: { id: Number(mangaId) },
            data: {
              source,
              remoteChaptersCount: mangaDetail.chapters?.length || 0,
            },
          });

          // Update metadata with details from the source
          await ctx.prisma.metadata.update({
            where: { id: manga.metadataId },
            data: {
              cover:
                mangaDetail.metadata.cover?.extraLarge ||
                mangaDetail.metadata.cover?.large ||
                mangaDetail.metadata.cover?.medium,
              authors: mangaDetail.metadata.staff?.story ? [...mangaDetail.metadata.staff.story] : undefined,
              genres: mangaDetail.metadata.genres || undefined,
              status: mangaDetail.metadata.status || undefined,
              summary: mangaDetail.metadata.summary || undefined,
              tags: mangaDetail.metadata.tags || undefined,
              urls: mangaDetail.metadata.urls || undefined,
            },
          });

          // Schedule a check immediately
          const updatedManga = await ctx.prisma.manga.findUniqueOrThrow({
            include: { library: true, sources: true },
            where: { id: Number(mangaId) },
          });
          await schedule(updatedManga, true);
        }

        logger.info(`Successfully added source ${source} to manga ${mangaId}`);
        return newSource;
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown database error';
        logger.error(`CRITICAL ERROR in addSource: ${errorMessage}`);
        if (err instanceof TRPCError) throw err;
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: errorMessage,
        });
      }
    }),
  removeSource: t.procedure
    .input(
      z.object({
        id: z.number(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id } = input;
      const sourceToRemove = await ctx.prisma.mangaSource.findUniqueOrThrow({
        where: { id },
      });
      const deleted = await ctx.prisma.mangaSource.delete({
        where: { id },
      });

      // Purge orphaned failed download jobs pointing to this deleted source
      const failedJobs = await downloadQueue.getFailed();
      for (const j of failedJobs) {
        if (j.data?.mangaId === sourceToRemove.mangaId && j.data?.source === sourceToRemove.source) {
          await j.remove();
        }
      }

      // If the removed source was the primary source, promote the next priority source!
      const manga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: sourceToRemove.mangaId },
      });

      if (manga.source === sourceToRemove.source) {
        const nextPrimary = await ctx.prisma.mangaSource.findFirst({
          where: { mangaId: sourceToRemove.mangaId },
          orderBy: { priority: 'asc' },
        });

        await ctx.prisma.manga.update({
          where: { id: sourceToRemove.mangaId },
          data: { source: nextPrimary ? nextPrimary.source : 'NONE' },
        });
      }

      return deleted;
    }),
  updateSourcePriority: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        sourcePriorities: z.array(
          z.object({
            id: z.number(),
            priority: z.number(),
          }),
        ),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { mangaId, sourcePriorities } = input;
      
      // Update all priorities first
      await ctx.prisma.$transaction(
        sourcePriorities.map((sp) =>
          ctx.prisma.mangaSource.update({
            where: { id: sp.id },
            data: { priority: sp.priority },
          }),
        ),
      );

      // Now find the one with priority 0
      const primarySource = await ctx.prisma.mangaSource.findFirst({
        where: { mangaId },
        orderBy: { priority: 'asc' },
      });

      if (primarySource) {
        await ctx.prisma.manga.update({
          where: { id: mangaId },
          data: { source: primarySource.source },
        });
      }
    }),
  updateInterval: t.procedure
    .input(
      z.object({
        id: z.number(),
        interval: z
          .string()
          .trim()
          .min(1)
          .refine((value) => isCronValid(value), {
            message: 'Invalid interval',
          }),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, interval } = input;
      const updatedManga = await ctx.prisma.manga.update({
        include: { library: true, metadata: true, sources: true },
        where: { id },
        data: {
          interval,
        },
      });
      await schedule(updatedManga, false);
      return updatedManga;
    }),
  getStaggerProgress: t.procedure.query(() => {
    return staggerProgress;
  }),
  autoStaggerAll: t.procedure
    .input(
      z.object({
        startHour: z.number().min(0).max(23),
        endHour: z.number().min(0).max(23),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { startHour, endHour } = input;
      if (startHour >= endHour) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'End hour must be greater than start hour',
        });
      }

      const mangas = await ctx.prisma.manga.findMany({
        where: {
          interval: {
            not: 'never',
          },
          isLocked: false,
        },
      });

      let count = 0;
      staggerProgress = { title: '', current: 0, total: mangas.length };

      // eslint-disable-next-line no-restricted-syntax
      for (const m of mangas) {
        staggerProgress.title = m.title;
        const interval = m.interval.trim();
        const isDailyCron = /^\d+ \d+ \* \* \*$/.test(interval);
        if (isDailyCron || interval === '0 * * * *') {
          const randomMinute = Math.floor(Math.random() * 60);
          const range = endHour - startHour + 1;
          const randomHour = startHour + Math.floor(Math.random() * range);
          const newInterval = `${randomMinute} ${randomHour} * * *`;

          // eslint-disable-next-line no-await-in-loop
          const updatedManga = await ctx.prisma.manga.update({
            include: { library: true, metadata: true, sources: true },
            where: { id: m.id },
            data: { interval: newInterval },
          });
          // eslint-disable-next-line no-await-in-loop
          await schedule(updatedManga, false);
          count += 1;
        }
        staggerProgress.current += 1;
      }

      staggerProgress = { title: '', current: 0, total: 0 };

      return { count };
    }),
  retryAllFailedJobs: t.procedure
    .input(z.object({ source: z.string().nullish() }).optional())
    .mutation(async ({ input, ctx }) => {
      clearMangalCache();
      const source = input?.source;
      const failed = await downloadQueue.getFailed(0, 1000);

      let jobsToRetry = failed;
      if (source && source !== 'Unknown') {
        const mangaIds = [...new Set(failed.map((j) => (j.data as any).mangaId))];
        const mangas = await ctx.prisma.manga.findMany({
          where: { id: { in: mangaIds } },
          select: { id: true, source: true },
        });
        const mangaMap = new Map(mangas.map((m) => [m.id, m.source]));

        jobsToRetry = failed.filter((j) => {
          const jobSource = (j.data as any).source || mangaMap.get((j.data as any).mangaId) || 'Unknown';
          return jobSource === source;
        });
      }

      // Read delay from settings — prevents rate-limiting when retrying many jobs
      const settings = await ctx.prisma.settings.findFirst();
      const delayMs = settings?.retryDelayMs ?? 2000;

      // Reset Circuit Breaker cooldowns for retried jobs
      await ctx.prisma.failedDownload.deleteMany({
        where: { isPaused: true },
      }).catch(() => {});

      // Sequential retry with configurable delay between each job
      for (let i = 0; i < jobsToRetry.length; i++) {
        await jobsToRetry[i]!.retry();
        if (i < jobsToRetry.length - 1) {
          // eslint-disable-next-line no-await-in-loop
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }

      return { success: true, retriedCount: jobsToRetry.length };
    }),
  retryJob: t.procedure.input(z.object({ jobId: z.string() })).mutation(async ({ input, ctx }) => {
    clearMangalCache();
    const { jobId } = input;
    const job = await downloadQueue.getJob(jobId);
    if (!job) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: `Job ${jobId} not found`,
      });
    }

    if (job.data?.mangaId !== undefined && job.data?.chapterIndex !== undefined) {
      const parsedChapterIndex = Number(String(job.data.chapterIndex).replace('@', ''));
      await ctx.prisma.failedDownload.deleteMany({
        where: {
          mangaId: job.data.mangaId,
          chapterIndex: parsedChapterIndex,
        },
      }).catch(() => {});
    }

    await job.retry();
    return { success: true };
  }),
  cancelJob: t.procedure.input(z.object({ jobId: z.string() })).mutation(async ({ input, ctx }) => {
    const { jobId } = input;
    const job = await downloadQueue.getJob(jobId);
    if (job) {
      if (job.data?.mangaId !== undefined && job.data?.chapterIndex !== undefined) {
        const parsedChapterIndex = Number(String(job.data.chapterIndex).replace('@', ''));
        await ctx.prisma.failedDownload.deleteMany({
          where: {
            mangaId: job.data.mangaId,
            chapterIndex: parsedChapterIndex,
          },
        }).catch(() => {});
      }

      try {
        const state = await job.getState();
        if (state === 'active') {
          try {
            await job.moveToFailed(new Error('Cancelled by user'), '0', true);
          } catch {
            // ignore
          }
        }
        await job.remove();
      } catch (err) {
        try {
          await job.discard();
          await job.remove();
        } catch {
          // ignore
        }
      }
    }
    return { success: true };
  }),
  failureStatsBySource: t.procedure.query(async ({ ctx }) => {
    const failed = await downloadQueue.getFailed(0, 1000);
    const sourceCounts = new Map<string, number>();

    const jobsWithoutSource = failed.filter((job) => {
      const { data } = job;
      return !data.source || data.source === 'Unknown';
    });
    const mangaIdsToFetch = [
      ...new Set(
        jobsWithoutSource.map((job) => {
          const { data } = job;
          return data.mangaId;
        }),
      ),
    ];

    let mangaMap = new Map();
    if (mangaIdsToFetch.length > 0) {
      const mangas = await ctx.prisma.manga.findMany({
        where: { id: { in: mangaIdsToFetch } },
        select: { id: true, source: true },
      });
      mangaMap = new Map(
        mangas.map((m) => {
          const { id, source } = m;
          return [id, source];
        }),
      );
    }

    failed.forEach((job) => {
      const { data } = job;
      let { source } = data;
      if (!source || source === 'Unknown') {
        source = mangaMap.get(data.mangaId) || 'Unknown';
      }
      const currentCount = sourceCounts.get(source) || 0;
      sourceCounts.set(source, currentCount + 1);
    });

    // Supplement with persistent circuit breaker failure tracking from DB if BullMQ jobs were evicted
    try {
      const dbFailures = await ctx.prisma.failedDownload.findMany({
        select: { source: true },
      });
      if (failed.length === 0 && dbFailures.length > 0) {
        dbFailures.forEach((df) => {
          const src = df.source || 'Unknown';
          const currentCount = sourceCounts.get(src) || 0;
          sourceCounts.set(src, currentCount + 1);
        });
      }
    } catch {
      // Graceful fallback if table is not yet created
    }

    return Array.from(sourceCounts.entries()).map(([source, count]) => ({
      source,
      count,
    }));
  }),
  failedJobs: t.procedure.query(async ({ ctx }) => {
    const failed = await downloadQueue.getFailed(0, 1000);
    const jobsData = failed.map((job) => {
      const { data } = job;
      return {
        id: job.id,
        mangaId: data.mangaId,
        chapterIndex: data.chapterIndex,
        source: data.source || 'Unknown',
        failedReason: job.failedReason,
        timestamp: job.timestamp,
      };
    });

    const mangaIds = [...new Set(jobsData.map((job) => job.mangaId))];
    const mangas = await ctx.prisma.manga.findMany({
      where: { id: { in: mangaIds } },
      select: { id: true, title: true, source: true, sources: { orderBy: { priority: 'asc' } } },
    });

    const mangaMap = new Map(
      mangas.map((m) => {
        const { id } = m;
        return [id, m];
      }),
    );

    let failedDownloads: any[] = [];
    try {
      failedDownloads = await ctx.prisma.failedDownload.findMany({
        where: { mangaId: { in: mangaIds } },
      });
    } catch {
      // Graceful fallback if table is not yet created
    }

    const failedDownloadMap = new Map(
      failedDownloads.map((fd) => [`${fd.mangaId}_${fd.chapterIndex}`, fd]),
    );

    return jobsData.map((job) => {
      const manga = mangaMap.get(job.mangaId);
      const parsedChapterIndex = Number(String(job.chapterIndex).replace('@', ''));
      const fd = failedDownloadMap.get(`${job.mangaId}_${parsedChapterIndex}`);
      return {
        ...job,
        mangaTitle: manga?.title || 'Unknown Manga',
        source: job.source === 'Unknown' ? manga?.source || 'Unknown' : job.source,
        configuredSources: manga?.sources?.map((s) => s.source) || [],
        attempts: fd?.attempts || 1,
        isPaused: fd?.isPaused || false,
        pausedUntil: fd?.pausedUntil ? fd.pausedUntil.toISOString() : null,
      };
    });
  }),
  downloadQueue: t.procedure.query(async ({ ctx }) => {
    const [active, waiting, recentCompleted, recentFailed, recentDbChapters] = await Promise.all([
      downloadQueue.getActive(),
      downloadQueue.getWaiting(),
      downloadQueue.getCompleted(0, 19),
      downloadQueue.getFailed(0, 9),
      ctx.prisma.chapter.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
          manga: {
            select: { id: true, title: true, source: true },
          },
        },
      }),
    ]);

    const allJobs = [
      ...active.map((j) => ({ ...j, status: 'active' as const })),
      ...waiting.map((j) => ({ ...j, status: 'waiting' as const })),
      ...recentCompleted.map((j) => ({ ...j, status: 'completed' as const })),
      ...recentFailed.map((j) => ({ ...j, status: 'failed' as const })),
    ];

    const mangaIds = [...new Set(allJobs.map((j) => (j.data as any).mangaId).filter(Boolean))];
    const mangas = await ctx.prisma.manga.findMany({
      where: { id: { in: mangaIds } },
      select: { id: true, title: true, source: true },
    });
    const mangaMap = new Map(mangas.map((m) => [m.id, m]));

    const mappedJobs = allJobs.map((j) => {
      const manga = mangaMap.get((j.data as any).mangaId);
      return {
        id: j.id ?? '',
        mangaId: (j.data as any).mangaId as number,
        mangaTitle: manga?.title ?? 'Unknown Manga',
        source: (j.data as any).source || manga?.source || 'Unknown',
        chapterIndex: (j.data as any).chapterIndex as number,
        status: j.status,
        progress: typeof j.progress === 'number' ? j.progress : 0,
        failedReason: (j as any).failedReason ?? null,
        timestamp: j.timestamp,
        processedOn: j.processedOn,
      };
    });

    // Supplement recent completed jobs with persistent DB records if BullMQ has fewer completed jobs
    // (e.g. after container redeployments, restarts, or BullMQ retention eviction)
    const existingCompletedKeys = new Set(
      mappedJobs
        .filter((j) => j.status === 'completed')
        .map((j) => `${j.mangaId}_${j.chapterIndex}`)
    );

    const neededDbCount = Math.max(0, 20 - recentCompleted.length);
    const supplementalDbJobs = recentDbChapters
      .filter((ch) => !existingCompletedKeys.has(`${ch.mangaId}_${ch.index}`))
      .slice(0, neededDbCount)
      .map((ch) => ({
        id: `db_ch_${ch.id}`,
        mangaId: ch.mangaId,
        mangaTitle: ch.manga?.title ?? 'Unknown Manga',
        source: ch.manga?.source ?? 'Unknown',
        chapterIndex: ch.index,
        status: 'completed' as const,
        progress: 100,
        failedReason: null,
        timestamp: ch.createdAt.getTime(),
        processedOn: ch.createdAt.getTime(),
      }));

    return [...mappedJobs, ...supplementalDbJobs];
  }),
  cleanQueue: t.procedure.mutation(async ({ ctx }) => {
    await Promise.all([
      downloadQueue.clean(0, 0, 'completed'),
      downloadQueue.clean(0, 0, 'failed'),
      checkChaptersQueue.clean(0, 0, 'completed'),
      checkChaptersQueue.clean(0, 0, 'failed'),
    ]);
    await ctx.prisma.failedDownload.deleteMany({}).catch(() => {});
    return { success: true };
  }),
  deleteChapter: t.procedure.input(z.object({ id: z.number() })).mutation(async ({ input, ctx }) => {
    const chapter = await ctx.prisma.chapter.findUnique({
      where: { id: input.id },
      include: { manga: { include: { library: true } } },
    });

    if (!chapter) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Chapter not found',
      });
    }

    // 1. Delete physical file
    try {
      const libraryPath = chapter.manga.library.path;
      const { fileName } = chapter;
      const filePath = path.join(libraryPath, sanitizer(chapter.manga.title), fileName);

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info(`Deleted physical file for chapter ${chapter.index}: ${filePath}`);
      }
    } catch (err) {
      logger.error(`Failed to delete physical file for chapter ${chapter.id}: ${err}`);
    }

    // 2. Delete from DB
    await ctx.prisma.chapter.delete({
      where: { id: input.id },
    });

    return { success: true };
  }),
  cleanupDuplicates: t.procedure.mutation(async ({ ctx }) => {
    logger.info('Starting manual duplicate chapter cleanup...');
    const mangas = await ctx.prisma.manga.findMany({
      include: { chapters: true },
    });

    let totalDeleted = 0;
    for (const manga of mangas) {
      const chapterMap = new Map<string, number[]>();
      for (const chapter of manga.chapters) {
        // Use mangaId + fileName + index as key for absolute duplication
        const key = `${manga.id}-${chapter.fileName}-${chapter.index}`;
        if (!chapterMap.has(key)) {
          chapterMap.set(key, []);
        }
        chapterMap.get(key)!.push(chapter.id);
      }

      const toDelete: number[] = [];
      for (const ids of chapterMap.values()) {
        if (ids.length > 1) {
          // Keep the first one, delete the rest
          toDelete.push(...ids.slice(1));
        }
      }

      if (toDelete.length > 0) {
        await ctx.prisma.chapter.deleteMany({
          where: { id: { in: toDelete } },
        });
        totalDeleted += toDelete.length;
      }
    }
    logger.info(`Cleanup complete. Deleted ${totalDeleted} duplicate chapters.`);
    return { deleted: totalDeleted };
  }),
  bulkUpdateIntervalByStatus: t.procedure
    .input(
      z.object({
        status: z.string().trim().min(1),
        interval: z
          .string()
          .trim()
          .min(1)
          .refine((value) => isCronValid(value), {
            message: 'Invalid interval',
          }),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { status, interval } = input;
      const targetMangas = await ctx.prisma.manga.findMany({
        where: {
          isLocked: false,
          metadata: {
            status: {
              equals: status,
              mode: 'insensitive',
            },
          },
        },
        include: { library: true, metadata: true, sources: true },
      });

      let updatedCount = 0;
      for (const m of targetMangas) {
        if (m.interval !== interval) {
          const updatedManga = await ctx.prisma.manga.update({
            where: { id: m.id },
            data: { interval },
            include: { library: true, metadata: true, sources: true },
          });
          await schedule(updatedManga, false);
          updatedCount += 1;
        }
      }

      logger.info(
        `bulkUpdateIntervalByStatus: updated ${updatedCount} unlocked manga with status ${status} to interval ${interval}`,
      );
      return { count: updatedCount };
    }),
  bulkLockByStatus: t.procedure
    .input(
      z.object({
        status: z.string().trim().min(1),
        isLocked: z.boolean(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { status, isLocked } = input;
      const targetMangas = await ctx.prisma.manga.findMany({
        where: {
          metadata: {
            status: {
              equals: status,
              mode: 'insensitive',
            },
          },
        },
        select: { id: true },
      });

      const res = await ctx.prisma.manga.updateMany({
        where: {
          id: { in: targetMangas.map((m) => m.id) },
        },
        data: { isLocked },
      });

      logger.info(`bulkLockByStatus: set isLocked=${isLocked} for ${res.count} manga with status ${status}`);
      return { count: res.count };
    }),
  toggleLock: t.procedure
    .input(z.object({ id: z.number(), isLocked: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      const { id, isLocked } = input;
      return ctx.prisma.manga.update({
        where: { id },
        data: { isLocked },
      });
    }),
  batchMigrateSource: t.procedure
    .input(
      z.object({
        mangaIds: z.array(z.number()),
        targetSource: z.string().trim().min(1),
        removeOldSources: z.boolean().default(false),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { mangaIds, targetSource, removeOldSources } = input;
      const mangas = await ctx.prisma.manga.findMany({
        where: { id: { in: mangaIds } },
        include: { metadata: true, sources: true },
      });

      const results: {
        id: number;
        title: string;
        success: boolean;
        matchedTitle?: string;
        chaptersCount?: number;
        reason?: string;
      }[] = [];

      let successCount = 0;

      const normalize = (t: string) =>
        t
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, ' ')
          .trim();

      for (const manga of mangas) {
        try {
          const cleanNoise = (str: string) =>
            str
              .replace(/\[[^\]]*\]|\([^\)]*\)/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();

          const rawCandidates = [
            manga.title,
            cleanNoise(manga.title),
            ...manga.sources.map((s) => s.title),
            ...manga.sources.map((s) => cleanNoise(s.title)),
            ...(manga.metadata?.synonyms || []),
          ];

          // Expand candidates with cleaned variations:
          // 1. Without leading articles ("The Archmage's Restaurant" -> "Archmage's Restaurant")
          const withoutArticles = rawCandidates.map((t) => t.replace(/^(the|a|an)\s+/i, '').trim());

          // 2. Main title before subtitle separator ("Katainaka no Ossan... ~Tada..." -> "Katainaka no Ossan, Kensei ni Naru")
          const beforeSubtitle = rawCandidates.map((t) => t.split(/[:~–—]/)[0].trim());

          const uniqueTitles = [
            ...new Set([...rawCandidates, ...withoutArticles, ...beforeSubtitle].filter((t) => Boolean(t) && t.length >= 3)),
          ];

          let bestMatch: { name: string; url: string; chapters?: any[] } | null = null;

          for (const title of uniqueTitles) {
            const { result } = await search(targetSource, title);
            const normTitle = normalize(title);

            // 1. Exact match
            let match = result.find((r) => r.mangal?.name && normalize(r.mangal.name) === normTitle);

            // 2. Partial containment match
            if (!match) {
              match = result.find(
                (r) =>
                  r.mangal?.name &&
                  (normalize(r.mangal.name).includes(normTitle) || normTitle.includes(normalize(r.mangal.name))),
              );
            }

            if (match?.mangal) {
              bestMatch = match.mangal;
              break;
            }
          }

          if (!bestMatch) {
            results.push({
              id: manga.id,
              title: manga.title,
              success: false,
              reason: `No se encontró en ${targetSource}`,
            });
            continue;
          }

          if (removeOldSources) {
            await ctx.prisma.mangaSource.deleteMany({
              where: {
                mangaId: manga.id,
                source: { not: targetSource },
              },
            });
          } else {
            const existingSources = await ctx.prisma.mangaSource.findMany({
              where: { mangaId: manga.id },
            });
            for (const s of existingSources) {
              if (s.source !== targetSource) {
                await ctx.prisma.mangaSource.update({
                  where: { id: s.id },
                  data: { priority: s.priority + 1 },
                });
              }
            }
          }

          await ctx.prisma.mangaSource.upsert({
            where: {
              mangaId_source: {
                mangaId: manga.id,
                source: targetSource,
              },
            },
            update: {
              title: bestMatch.name,
              priority: 0,
            },
            create: {
              mangaId: manga.id,
              source: targetSource,
              title: bestMatch.name,
              priority: 0,
            },
          });

          await ctx.prisma.manga.update({
            where: { id: manga.id },
            data: {
              source: targetSource,
              remoteChaptersCount: bestMatch.chapters?.length || 0,
            },
          });

          successCount += 1;
          results.push({
            id: manga.id,
            title: manga.title,
            success: true,
            matchedTitle: bestMatch.name,
            chaptersCount: bestMatch.chapters?.length || 0,
          });
        } catch (err: any) {
          logger.error(`batchMigrateSource failed for manga ${manga.title}: ${err}`);
          results.push({
            id: manga.id,
            title: manga.title,
            success: false,
            reason: err?.message || String(err),
          });
        }
      }

      return {
        total: mangas.length,
        successCount,
        failedCount: mangas.length - successCount,
        results,
      };
    }),
  setAcceptedStandalone: t.procedure
    .input(
      z.object({
        ids: z.array(z.number()),
        isAcceptedStandalone: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const mangas = await ctx.prisma.manga.findMany({
        where: { id: { in: input.ids } },
        select: { id: true, title: true },
      });

      await ctx.prisma.manga.updateMany({
        where: { id: { in: input.ids } },
        data: {
          isAcceptedStandalone: input.isAcceptedStandalone,
        },
      });

      if (input.isAcceptedStandalone) {
        for (const m of mangas) {
          try {
            await removeJob(m.title);
          } catch (err) {
            logger.warn(`Failed to remove job for standalone manga ${m.title}: ${err}`);
          }
        }
      }

      return {
        success: true,
        count: mangas.length,
      };
    }),
  downloadChapterFromAlternativeSource: t.procedure
    .input(
      z.object({
        jobId: z.string(),
        mangaId: z.number(),
        chapterIndex: z.number(),
        newSource: z.string().trim().min(1),
        newSourceTitle: z.string().trim().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { jobId, mangaId, chapterIndex, newSource, newSourceTitle } = input;
      const manga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: mangaId },
        include: { sources: true, metadata: true },
      });

      const settings = await ctx.prisma.settings.findFirst();
      const strategy = settings?.alternativeSourceMatching ?? 'exact';

      let actualTitle = newSourceTitle || manga.title;
      if (!newSourceTitle && strategy === 'fuzzy') {
        try {
          // 1. Try primary title
          const { result } = await search(newSource, manga.title);
          let bestMatch = result.find((r) => !!r.mangal?.name);

          // 2. Fallback to synonyms if no match found
          if (!bestMatch && manga.metadata?.synonyms && manga.metadata.synonyms.length > 0) {
            logger.info(`Primary title search failed for ${newSource}. Trying synonyms for ${manga.title}...`);
            for (const synonym of manga.metadata.synonyms) {
              const { result: synResult } = await search(newSource, synonym);
              bestMatch = synResult.find((r) => !!r.mangal?.name);
              if (bestMatch) {
                logger.info(`Found match using synonym: ${synonym}`);
                break;
              }
            }
          }

          if (bestMatch?.mangal?.name) {
            actualTitle = bestMatch.mangal.name;
          }
        } catch (err) {
          logger.error(`Fuzzy search fallback failed for source ${newSource}: ${err}`);
        }
      }

      // Ensure source exists in MangaSource mapping table
      const existingMangaSource = manga.sources.find((s) => s.source === newSource);
      if (!existingMangaSource) {
        const lastSource = manga.sources.sort((a, b) => b.priority - a.priority)[0];
        await ctx.prisma.mangaSource.create({
          data: {
            mangaId,
            source: newSource,
            title: actualTitle,
            priority: lastSource ? lastSource.priority + 1 : 0,
          },
        });
      }

      // Remove the specific failed download job
      const job = await downloadQueue.getJob(jobId);
      if (job) {
        await job.remove();
      } else {
        const failedJobs = await downloadQueue.getFailed();
        const found = failedJobs.find((j) => j.data?.mangaId === mangaId && j.data?.chapterIndex === chapterIndex);
        if (found) {
          await found.remove();
        }
      }

      // Reset Circuit Breaker tracking for this chapter when downloading from an alternative source
      await ctx.prisma.failedDownload.deleteMany({
        where: {
          mangaId,
          chapterIndex,
        },
      }).catch(() => {});

      // Enqueue fresh chapter download configured targeting the alternative source
      const optsJobId = `${sanitizer(manga.title)}_${chapterIndex}_download`;
      await downloadQueue.add(
        `${sanitizer(manga.title)}_chapter#${chapterIndex}_download`,
        {
          mangaId,
          chapterIndex,
          source: newSource,
          sourceTitle: actualTitle,
        },
        {
          jobId: optsJobId,
        },
      );

      return { success: true, actualTitle };
    }),
  switchMangaPrimarySource: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        newSource: z.string().trim().min(1),
        newSourceTitle: z.string().trim().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { mangaId, newSource, newSourceTitle } = input;
      const manga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: mangaId },
        include: { sources: true, metadata: true },
      });

      const settings = await ctx.prisma.settings.findFirst();
      const strategy = settings?.alternativeSourceMatching ?? 'exact';

      let actualTitle = newSourceTitle || manga.title;
      if (!newSourceTitle && strategy === 'fuzzy') {
        try {
          // 1. Try primary title
          const { result } = await search(newSource, manga.title);
          let bestMatch = result.find((r) => !!r.mangal?.name);

          // 2. Fallback to synonyms if no match found
          if (!bestMatch && manga.metadata?.synonyms && manga.metadata.synonyms.length > 0) {
            logger.info(
              `Primary title search failed during switch to ${newSource}. Trying synonyms for ${manga.title}...`,
            );
            for (const synonym of manga.metadata.synonyms) {
              const { result: synResult } = await search(newSource, synonym);
              bestMatch = synResult.find((r) => !!r.mangal?.name);
              if (bestMatch) {
                logger.info(`Found switch match using synonym: ${synonym}`);
                break;
              }
            }
          }

          if (bestMatch?.mangal?.name) {
            actualTitle = bestMatch.mangal.name;
          }
        } catch (err) {
          logger.error(`Fuzzy search fallback failed for source switching targeting ${newSource}: ${err}`);
        }
      }

      // Update parent manga string directly
      await ctx.prisma.manga.update({
        where: { id: mangaId },
        data: { source: newSource },
      });

      // Rearrange priorities in MangaSource mapping table so the newSource takes priority 0
      const otherSources = manga.sources.filter((s) => s.source !== newSource);
      await ctx.prisma.$transaction([
        // Upsert newSource row as priority 0
        ctx.prisma.mangaSource.upsert({
          where: { mangaId_source: { mangaId, source: newSource } },
          update: { priority: 0, title: actualTitle },
          create: { mangaId, source: newSource, title: actualTitle, priority: 0 },
        }),
        // Shift remaining sources down by 1
        ...otherSources.map((s, idx) =>
          ctx.prisma.mangaSource.update({
            where: { id: s.id },
            data: { priority: idx + 1 },
          }),
        ),
      ]);

      // Purge all outstanding failed download jobs for this manga to reset error state cleanly
      const failedJobs = await downloadQueue.getFailed();
      for (const j of failedJobs) {
        if (j.data?.mangaId === mangaId) {
          await j.remove();
        }
      }

      // Reset all circuit breaker failure tracking for this manga on source switch
      await ctx.prisma.failedDownload.deleteMany({
        where: { mangaId },
      }).catch(() => {});

      // Immediately schedule check/download from the new parent source
      const updatedManga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: mangaId },
        include: { sources: true, library: true },
      });
      schedule(updatedManga, true);

      return { success: true, actualTitle };
    }),
  resetCircuitBreaker: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        chapterIndex: z.number().optional(),
        source: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { mangaId, chapterIndex, source } = input;
      await ctx.prisma.failedDownload.deleteMany({
        where: {
          mangaId,
          ...(chapterIndex !== undefined ? { chapterIndex } : {}),
          ...(source ? { source } : {}),
        },
      });
      return { success: true };
    }),
  resetAllCircuitBreakers: t.procedure
    .input(
      z.object({
        mangaId: z.number().optional(),
      }).optional()
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.prisma.failedDownload.deleteMany({
        where: input?.mangaId ? { mangaId: input.mangaId } : {},
      });
      return { success: true };
    }),
  getCircuitBreakerStatus: t.procedure
    .input(z.object({ mangaId: z.number() }))
    .query(async ({ ctx, input }) => {
      try {
        const now = new Date();
        return await ctx.prisma.failedDownload.findMany({
          where: {
            mangaId: input.mangaId,
            isPaused: true,
            OR: [{ pausedUntil: null }, { pausedUntil: { gt: now } }],
          },
          orderBy: { chapterIndex: 'asc' },
        });
      } catch {
        return [];
      }
    }),
  triggerStatusAudit: t.procedure.mutation(async () => {
    await triggerStatusAuditNow();
    return { success: true };
  }),
  bulkUpdateInterval: t.procedure
    .input(z.object({ ids: z.array(z.number()), interval: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.prisma.manga.updateMany({
        where: { id: { in: input.ids } },
        data: { interval: input.interval },
      });
      return { success: true, count: result.count };
    }),
  sourceStats: t.procedure.query(async ({ ctx }) => {
    const mangaCounts = await ctx.prisma.manga.groupBy({
      by: ['source'],
      _count: {
        id: true,
      },
    });

    const chapters = await ctx.prisma.chapter.findMany({
      select: {
        size: true,
        manga: {
          select: {
            source: true,
          },
        },
      },
    });

    const sourceSizes: Record<string, number> = {};
    for (const ch of chapters) {
      const src = ch.manga.source;
      sourceSizes[src] = (sourceSizes[src] || 0) + ch.size;
    }

    return mangaCounts.map((mc) => {
      return {
        source: mc.source,
        mangaCount: mc._count.id,
        totalSize: sourceSizes[mc.source] || 0,
      };
    });
  }),
  redownloadChapter: t.procedure
    .input(z.object({ chapterId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const chapter = await ctx.prisma.chapter.findUnique({
        where: { id: input.chapterId },
        include: { manga: { include: { library: true } } },
      });
      if (!chapter) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Chapter not found' });
      }

      if (chapter.fileName) {
        const filePath = path.join(chapter.manga.library.path, sanitizer(chapter.manga.title), chapter.fileName);
        await fs.promises.unlink(filePath).catch(() => {});
      }

      await ctx.prisma.chapter.delete({ where: { id: input.chapterId } });
      await checkChaptersQueue.add(nanoid(), { mangaId: chapter.mangaId });

      return { success: true };
    }),
  redownloadChapterRange: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        startChapter: z.number(),
        endChapter: z.number(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { mangaId, startChapter, endChapter } = input;
      const manga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: mangaId },
        include: { library: true },
      });

      const minIdx = Math.min(startChapter, endChapter);
      const maxIdx = Math.max(startChapter, endChapter);

      const chapters = await ctx.prisma.chapter.findMany({
        where: {
          mangaId,
          index: {
            gte: minIdx,
            lte: maxIdx,
          },
        },
      });

      if (chapters.length === 0) {
        return { success: true, count: 0 };
      }

      const mangaDir = path.join(manga.library.path, sanitizer(manga.title));
      for (const ch of chapters) {
        if (ch.fileName) {
          const filePath = path.join(mangaDir, ch.fileName);
          await fs.promises.unlink(filePath).catch(() => {});
        }
      }

      await ctx.prisma.chapter.deleteMany({
        where: { id: { in: chapters.map((c) => c.id) } },
      });

      await checkChaptersQueue.add(nanoid(), { mangaId });

      return { success: true, count: chapters.length };
    }),
  deleteChapters: t.procedure
    .input(
      z.object({
        mangaId: z.number().optional(),
        chapterIds: z.array(z.number()),
        deleteFiles: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { mangaId, chapterIds, deleteFiles } = input;
      if (chapterIds.length === 0) return { success: true, count: 0 };

      const whereClause = mangaId ? { mangaId, id: { in: chapterIds } } : { id: { in: chapterIds } };
      const chapters = await ctx.prisma.chapter.findMany({
        where: whereClause,
        include: { manga: { include: { library: true } } },
      });

      if (deleteFiles) {
        for (const ch of chapters) {
          if (ch.fileName && ch.manga) {
            const filePath = path.join(getMangaPath(ch.manga.library.path, ch.manga.title), ch.fileName);
            await fs.promises.unlink(filePath).catch(() => {});
          }
        }
      }

      const matchedIds = chapters.map((c) => c.id);
      if (matchedIds.length > 0) {
        await ctx.prisma.chapter.deleteMany({
          where: { id: { in: matchedIds } },
        });
      }

      return { success: true, count: matchedIds.length };
    }),
  redownloadChapters: t.procedure
    .input(
      z.object({
        mangaId: z.number(),
        chapterIds: z.array(z.number()).min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { mangaId, chapterIds } = input;
      const manga = await ctx.prisma.manga.findUnique({
        where: { id: mangaId },
        include: { library: true },
      });
      if (!manga) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Manga not found' });
      }

      const chapters = await ctx.prisma.chapter.findMany({
        where: { mangaId, id: { in: chapterIds } },
      });
      if (chapters.length === 0) {
        return { success: true, count: 0 };
      }

      const mangaDir = getMangaPath(manga.library.path, manga.title);
      for (const ch of chapters) {
        if (ch.fileName) {
          const filePath = path.join(mangaDir, ch.fileName);
          await fs.promises.unlink(filePath).catch(() => {});
        }
      }

      await ctx.prisma.chapter.deleteMany({
        where: { id: { in: chapters.map((c) => c.id) } },
      });

      await checkChaptersQueue.add(nanoid(), { mangaId });

      return { success: true, count: chapters.length };
    }),
  auditMangaIntegrity: t.procedure
    .input(z.object({ mangaId: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      const { auditIntegrityQueue } = await import('../../queue/auditIntegrity');
      const mangas = await ctx.prisma.manga.findMany({
        where: input.mangaId ? { id: input.mangaId } : undefined,
        select: { id: true },
      });

      for (const manga of mangas) {
        await auditIntegrityQueue.add(nanoid(), { mangaId: manga.id });
      }

      return { success: true, queuedCount: mangas.length };
    }),
  triggerGlobalIntegrityAudit: t.procedure.mutation(async () => {
    const { triggerGlobalIntegrityAudit } = await import('../../queue/auditIntegrity');
    await triggerGlobalIntegrityAudit();
    return { success: true };
  }),
  reportCorruptChapter: t.procedure
    .input(z.object({ chapterId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const chapter = await ctx.prisma.chapter.findUnique({
        where: { id: input.chapterId },
        include: { manga: true },
      });

      if (!chapter) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Chapter not found' });
      }

      logger.warn(
        `[Reader Report] Chapter #${chapter.index} (${chapter.fileName || 'unknown'}) for "${chapter.manga.title}" reported corrupt by reader. Enqueuing background audit.`
      );

      const { auditIntegrityQueue } = await import('../../queue/auditIntegrity');
      await auditIntegrityQueue.add(nanoid(), { mangaId: chapter.mangaId });

      return { success: true };
    }),
  reportCorruptChapters: t.procedure
    .input(z.object({ chapterIds: z.array(z.number()).min(1) }))
    .mutation(async ({ ctx, input }) => {
      const chapters = await ctx.prisma.chapter.findMany({
        where: { id: { in: input.chapterIds } },
        select: { id: true, mangaId: true },
      });

      if (chapters.length === 0) {
        return { success: true, processedCount: 0, queuedAudits: 0 };
      }

      const uniqueMangaIds = Array.from(new Set(chapters.map((c) => c.mangaId)));
      logger.warn(
        `[Reader Batch Report] ${chapters.length} chapter(s) across ${uniqueMangaIds.length} series reported corrupt. Enqueuing deduplicated integrity audit(s).`,
      );

      const { auditIntegrityQueue } = await import('../../queue/auditIntegrity');
      for (const mangaId of uniqueMangaIds) {
        await auditIntegrityQueue.add(nanoid(), { mangaId });
      }

      return {
        success: true,
        processedCount: chapters.length,
        queuedAudits: uniqueMangaIds.length,
      };
    }),
  suggestBetterSources: t.procedure
    .input(z.object({ mangaId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const manga = await ctx.prisma.manga.findUniqueOrThrow({
        where: { id: input.mangaId },
        include: {
          chapters: { select: { fileName: true, index: true } },
          sources: true,
          metadata: { select: { synonyms: true } },
        },
      });

      const scraperCore: ScraperCore = manga.scraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';
      const localMax = getEffectiveMaxChapter(manga.chapters);
      const primarySourceObj =
        manga.sources.sort((a, b) => a.priority - b.priority)[0] || { source: manga.source, title: manga.title };

      let currentSourceMax = localMax;
      if (primarySourceObj.source && primarySourceObj.source !== 'NONE') {
        try {
          const currentRemote = await getChaptersFromRemote(
            primarySourceObj.source,
            primarySourceObj.title,
            scraperCore,
          );
          const remoteMax = getEffectiveMaxChapter(currentRemote);
          if (remoteMax > currentSourceMax) {
            currentSourceMax = remoteMax;
          }
        } catch {
          // ignore
        }
      }

      const normalizeTitle = (str: string) =>
        str
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .trim();

      const candidateQueries = Array.from(
        new Set(
          [
            manga.title,
            primarySourceObj.title,
            manga.title.split(/[:~–—]/)[0]?.trim() || '',
            ...(manga.metadata?.synonyms || []).slice(0, 2),
          ].filter((q) => q && q.length >= 3),
        ),
      ).slice(0, 3);

      const allSources = await getAvailableSources();
      const targetSources = allSources.filter((s) => s !== primarySourceObj.source);

      const suggestionsMap = new Map<
        string,
        {
          source: string;
          matchedTitle: string;
          remoteMaxChapter: number;
          remoteTotalEntries: number;
          delta: number;
          isBetter: boolean;
        }
      >();

      const normTargets = new Set(candidateQueries.map(normalizeTitle).filter(Boolean));

      for (const query of candidateQueries) {
        const remainingSources = targetSources.filter((s) => !suggestionsMap.has(s));
        if (remainingSources.length === 0) break;

        const { result } = await search(remainingSources, query, scraperCore);
        for (const r of result || []) {
          if (!r.source || !r.mangal?.name || suggestionsMap.has(r.source)) continue;
          const normResult = normalizeTitle(r.mangal.name);
          const isMatch = Array.from(normTargets).some(
            (nt) => normResult === nt || normResult.includes(nt) || nt.includes(normResult),
          );
          if (!isMatch) continue;

          const chapters = r.mangal.chapters || [];
          const remoteMaxChapter = getEffectiveMaxChapter(chapters);
          const remoteTotalEntries = chapters.length;
          if (remoteMaxChapter <= 0) continue;

          const delta = remoteMaxChapter - currentSourceMax;
          suggestionsMap.set(r.source, {
            source: r.source,
            matchedTitle: r.mangal.name,
            remoteMaxChapter,
            remoteTotalEntries,
            delta,
            isBetter: delta > 0,
          });
        }
      }

      const suggestions = Array.from(suggestionsMap.values()).sort(
        (a, b) => b.remoteMaxChapter - a.remoteMaxChapter || b.remoteTotalEntries - a.remoteTotalEntries,
      );

      return {
        mangaId: manga.id,
        title: manga.title,
        currentSource: primarySourceObj.source,
        localMaxChapter: localMax,
        currentSourceMaxChapter: currentSourceMax,
        scraperCore,
        suggestions,
      };
    }),
  scanReleasingBetterSources: t.procedure
    .input(z.object({ limit: z.number().min(1).max(30).optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const limit = input?.limit ?? 10;
      const releasingMangas = await ctx.prisma.manga.findMany({
        where: {
          isAcceptedStandalone: false,
          source: { not: 'NONE' },
          metadata: { status: 'RELEASING' },
        },
        include: {
          chapters: { select: { fileName: true, index: true } },
          sources: true,
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
      });

      const allSources = await getAvailableSources();
      const normalizeTitle = (str: string) =>
        str
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .trim();

      const results: Array<{
        mangaId: number;
        title: string;
        currentSource: string;
        currentMaxChapter: number;
        bestSource: string;
        bestMatchedTitle: string;
        bestMaxChapter: number;
        delta: number;
      }> = [];

      for (const manga of releasingMangas) {
        const scraperCore: ScraperCore = manga.scraperCore === 'mangal' ? 'mangal' : 'kaizen-mangal';
        const currentMax = getEffectiveMaxChapter(manga.chapters);
        const normTitle = normalizeTitle(manga.title);
        const otherSources = allSources.filter((s) => s !== manga.source);
        if (otherSources.length === 0) continue;

        try {
          const { result } = await search(otherSources, manga.title, scraperCore);
          let best: { source: string; title: string; maxCh: number } | null = null;
          for (const r of result || []) {
            if (!r.source || !r.mangal?.name) continue;
            const normRes = normalizeTitle(r.mangal.name);
            if (normRes !== normTitle && !normRes.includes(normTitle) && !normTitle.includes(normRes)) {
              continue;
            }
            const maxCh = getEffectiveMaxChapter(r.mangal.chapters || []);
            if (maxCh > currentMax && (!best || maxCh > best.maxCh)) {
              best = { source: r.source, title: r.mangal.name, maxCh };
            }
          }
          if (best) {
            results.push({
              mangaId: manga.id,
              title: manga.title,
              currentSource: manga.source,
              currentMaxChapter: currentMax,
              bestSource: best.source,
              bestMatchedTitle: best.title,
              bestMaxChapter: best.maxCh,
              delta: best.maxCh - currentMax,
            });
          }
        } catch {
          // ignore per-manga search errors
        }
      }

      return {
        scannedCount: releasingMangas.length,
        recommendations: results.sort((a, b) => b.delta - a.delta),
      };
    }),
  getBetterSourceScanStatus: t.procedure.query(async () => {
    return getBetterSourceScanStatus();
  }),
  cancelBetterSourceScan: t.procedure.mutation(async () => {
    return cancelBetterSourceScan();
  }),
  startBetterSourceScan: t.procedure
    .input(
      z
        .object({
          limit: z.number().min(1).max(500).optional(),
          readingOnly: z.boolean().optional(),
        })
        .optional(),
    )
    .mutation(async ({ input }) => {
      return startBetterSourceScan({ limit: input?.limit, readingOnly: input?.readingOnly });
    }),
  getMangaBetterSourceScanStatus: t.procedure
    .input(z.object({ mangaId: z.number() }))
    .query(async ({ input }) => {
      const status = await getMangaBetterSourceScanStatus(input.mangaId);
      if (!status) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Manga ${input.mangaId} not found` });
      }
      return status;
    }),
  startMangaBetterSourceScan: t.procedure
    .input(z.object({ mangaId: z.number() }))
    .mutation(async ({ input }) => {
      const result = await startMangaBetterSourceScan(input.mangaId);
      if (!result) {
        throw new TRPCError({ code: 'NOT_FOUND', message: `Manga ${input.mangaId} not found` });
      }
      return result;
    }),
  cancelMangaBetterSourceScan: t.procedure
    .input(z.object({ mangaId: z.number() }))
    .mutation(async ({ input }) => {
      return cancelMangaBetterSourceScan(input.mangaId);
    }),
});
