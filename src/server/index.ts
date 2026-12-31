import { createBullBoard } from '@bull-board/api';
import { BullAdapter } from '@bull-board/api/bullAdapter';
import { ExpressAdapter } from '@bull-board/express';
import express, { Request, Response } from 'express';
import next from 'next';
import { logger } from '../utils/logging';
import {
  auditIntegrityQueue,
  scheduleAuditIntegrity,
  startAuditIntegrityWorker,
} from './queue/auditIntegrity';
import {
  checkChaptersQueue,
  scheduleAll,
  startCheckChaptersWorker,
} from './queue/checkChapters';
import {
  checkOutOfSyncChaptersQueue,
  startCheckOutOfSyncChaptersWorker,
} from './queue/checkOutOfSyncChapters';
import { downloadQueue, startDownloadWorker } from './queue/download';
import {
  fixOutOfSyncChaptersQueue,
  startFixOutOfSyncChaptersWorker,
} from './queue/fixOutOfSyncChapters';
import { integrationQueue, startIntegrationWorker } from './queue/integration';
import { notificationQueue, startNotificationWorker } from './queue/notify';
import { updateMetadataQueue, startUpdateMetadataWorker } from './queue/updateMetadata';
import {
  refreshMangaStatusQueue,
  scheduleMangaStatusRefresh,
  startRefreshMangaStatusWorker,
} from './queue/refreshMangaStatus';
import {
  notificationDigestQueue,
  scheduleNotificationDigest,
  startNotificationDigestWorker,
} from './queue/digest';
import { syncAllSources } from './utils/sources';
import { ensureMangalDefaults, startPeriodicCoreVersionCheck } from './utils/mangal';
import { ensureSettingsColumnsExist, ensureUserColumnsExist } from './utils/settings-cache';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/bull/queues');

createBullBoard({
  queues: [
    new BullAdapter(downloadQueue),
    new BullAdapter(checkChaptersQueue),
    new BullAdapter(notificationQueue),
    new BullAdapter(notificationDigestQueue),
    new BullAdapter(updateMetadataQueue),
    new BullAdapter(integrationQueue),
    new BullAdapter(checkOutOfSyncChaptersQueue),
    new BullAdapter(fixOutOfSyncChaptersQueue),
    new BullAdapter(refreshMangaStatusQueue),
    new BullAdapter(auditIntegrityQueue),
  ],
  serverAdapter,
});

function startAllBackgroundWorkers() {
  startDownloadWorker();
  startCheckChaptersWorker();
  startNotificationWorker();
  startNotificationDigestWorker();
  startUpdateMetadataWorker();
  startIntegrationWorker();
  startCheckOutOfSyncChaptersWorker();
  startFixOutOfSyncChaptersWorker();
  startRefreshMangaStatusWorker();
  startAuditIntegrityWorker();
  logger.info('[Startup Workers] All BullMQ background workers initialized and active.');
}

(async () => {
  try {
    await app.prepare();
    const port = process.env.KAIZEN_PORT || process.env.KAIZOKU_PORT || 3000;

    // 1. Self-healing database schema check before exposing routes
    await ensureSettingsColumnsExist();
    await ensureUserColumnsExist();

    // 2. Bind HTTP server FIRST so UI, REST API, and healthchecks are strictly operational
    //    before any background scheduler or BullMQ worker begins processing jobs
    const server = express();
    server.use('/bull/queues', serverAdapter.getRouter()).all('*', (req: Request, res: Response) => {
      return handle(req, res);
    });

    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, () => {
        logger.info(`> Ready on http://localhost:${port} - env ${process.env.NODE_ENV}`);
        resolve();
      });
    });

    // 3. Only after HTTP server is actively listening: register recurring schedules & start BullMQ workers
    (async () => {
      try {
        await scheduleAll();
        await scheduleMangaStatusRefresh();
        await scheduleNotificationDigest();
        await scheduleAuditIntegrity();
      } catch (schedErr) {
        logger.error(`[Startup Scheduler] Error registering recurring schedules: ${schedErr}`);
      }

      startAllBackgroundWorkers();

      // Ensure default Mangal export format is initialized (defaults to cbz for full AVIF compatibility)
      ensureMangalDefaults().catch((err) => {
        logger.warn(`[Startup Mangal Config] Initializing mangal defaults warning: ${err}`);
      });

      // Periodic kaizen-mangal core version & Kaizen contract compatibility checker (every 12h)
      startPeriodicCoreVersionCheck();

      // Sincronizar y reactivar fuentes en segundo plano al arrancar
      syncAllSources().catch((err) => {
        logger.error(`[Startup Source Sync] Falló la sincronización en segundo plano: ${err}`);
      });
    })();
  } catch (e) {
    logger.error(e);
    process.exit(1);
  }
})();
