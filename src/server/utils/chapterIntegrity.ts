import AdmZip from 'adm-zip';
import fs from 'fs';
import type { FileHandle } from 'fs/promises';
import { logger } from '../../utils/logging';

export interface IntegrityCheckResult {
  isValid: boolean;
  reason?: string;
  entryCount?: number;
  fileSizeBytes?: number;
  firstPageBase64?: string;
  firstPageFileName?: string;
}

interface ParsedZipEntry {
  entryName: string;
  isDirectory: boolean;
  uncompressedSize: number;
}

async function readChunkAsync(
  fd: FileHandle,
  length: number,
  position: number,
): Promise<Buffer> {
  const buf = Buffer.allocUnsafe(length);
  let totalRead = 0;
  while (totalRead < length) {
    // eslint-disable-next-line no-await-in-loop
    const { bytesRead } = await fd.read(buf, totalRead, length - totalRead, position + totalRead);
    if (bytesRead === 0) break;
    totalRead += bytesRead;
  }
  return totalRead === length ? buf : Buffer.from(buf.buffer, buf.byteOffset, totalRead);
}

/**
 * Reads the ZIP Central Directory asynchronously from the tail of the archive
 * without loading multi-megabyte compressed image payloads into memory or blocking the Node.js event loop.
 * Returns null if the archive uses ZIP64 extensions or non-standard framing so caller can fall back.
 */
async function readCentralDirectoryEntriesAsync(
  fd: FileHandle,
  fileSize: number,
): Promise<ParsedZipEntry[] | null> {
  // End of Central Directory (EOCD) is 22 bytes + optional up to 65535-byte comment
  const maxEocdWindow = 65557;
  const tailSize = Math.min(fileSize, maxEocdWindow);
  const tailOffset = fileSize - tailSize;
  const tailBuf = await readChunkAsync(fd, tailSize, tailOffset);

  if (tailBuf.length < 22) {
    return null;
  }

  let eocdPos = -1;
  for (let pos = tailBuf.length - 22; pos >= 0; pos -= 1) {
    if (
      tailBuf[pos] === 0x50 &&
      tailBuf[pos + 1] === 0x4b &&
      tailBuf[pos + 2] === 0x05 &&
      tailBuf[pos + 3] === 0x06
    ) {
      const commentLen = tailBuf.readUInt16LE(pos + 20);
      if (pos + 22 + commentLen === tailBuf.length) {
        eocdPos = pos;
        break;
      }
    }
  }

  if (eocdPos === -1) {
    return null;
  }

  const cdSize = tailBuf.readUInt32LE(eocdPos + 12);
  const cdOffset = tailBuf.readUInt32LE(eocdPos + 16);

  // Fallback for ZIP64 markers or implausible offsets
  if (
    cdSize === 0xffffffff ||
    cdOffset === 0xffffffff ||
    cdSize > 32 * 1024 * 1024 ||
    cdOffset + cdSize > fileSize
  ) {
    return null;
  }

  if (cdSize === 0) {
    return [];
  }

  let cdBuf: Buffer;
  if (cdOffset >= tailOffset && cdOffset + cdSize <= tailOffset + tailBuf.length) {
    const startInTail = cdOffset - tailOffset;
    cdBuf = Buffer.from(tailBuf.buffer, tailBuf.byteOffset + startInTail, cdSize);
  } else {
    cdBuf = await readChunkAsync(fd, cdSize, cdOffset);
    if (cdBuf.length < cdSize) {
      return null;
    }
  }

  const entries: ParsedZipEntry[] = [];
  let offset = 0;
  while (offset + 46 <= cdBuf.length) {
    // Central Directory File Header signature: PK\x01\x02
    if (
      cdBuf[offset] !== 0x50 ||
      cdBuf[offset + 1] !== 0x4b ||
      cdBuf[offset + 2] !== 0x01 ||
      cdBuf[offset + 3] !== 0x02
    ) {
      return null;
    }

    const uncompressedSize = cdBuf.readUInt32LE(offset + 24);
    if (uncompressedSize === 0xffffffff) {
      return null;
    }

    const fileNameLen = cdBuf.readUInt16LE(offset + 28);
    const extraFieldLen = cdBuf.readUInt16LE(offset + 30);
    const fileCommentLen = cdBuf.readUInt16LE(offset + 32);
    const nextOffset = offset + 46 + fileNameLen + extraFieldLen + fileCommentLen;

    if (nextOffset > cdBuf.length) {
      return null;
    }

    const entryName = cdBuf.toString('utf8', offset + 46, offset + 46 + fileNameLen);
    const isDirectory = entryName.endsWith('/') || entryName.endsWith('\\');

    entries.push({
      entryName,
      isDirectory,
      uncompressedSize,
    });

    offset = nextOffset;
  }

  return entries;
}

/**
 * Validates a .cbz (ZIP) file on disk to ensure it is not corrupt, zero-byte,
 * or an HTML error page (e.g. 403 / 404 / Cloudflare challenge) saved as an archive.
 */
export async function validateCbzIntegrity(
  filePath: string,
  includePreview = false,
): Promise<IntegrityCheckResult> {
  try {
    let stats: fs.Stats;
    try {
      stats = await fs.promises.stat(filePath);
    } catch {
      return { isValid: false, reason: 'File does not exist on disk' };
    }

    // Files < 10KB are almost certainly 0-byte, text error responses, or broken captures.
    if (stats.size < 10 * 1024) {
      return { isValid: false, reason: `File size too small (${stats.size} bytes < 10 KB threshold)` };
    }

    let fastEntries: ParsedZipEntry[] | null = null;
    const fd = await fs.promises.open(filePath, 'r');
    try {
      // Read the first 100 bytes of the file
      const headerBuf = await readChunkAsync(fd, Math.min(100, stats.size), 0);

      // Check if the file starts with ZIP magic bytes (PK\x03\x04, PK\x05\x06, or PK\x07\x08)
      const isZip = headerBuf.length >= 2 && headerBuf[0] === 0x50 && headerBuf[1] === 0x4b;

      if (!isZip) {
        const headerStr = headerBuf.toString('utf8').trim().toLowerCase();
        if (
          headerStr.includes('<!doctype') ||
          headerStr.includes('<html') ||
          headerStr.includes('403 forbidden') ||
          headerStr.includes('404 not found') ||
          headerStr.includes('502 bad gateway') ||
          headerStr.includes('503 service') ||
          headerStr.includes('cloudflare')
        ) {
          return { isValid: false, reason: 'File contains HTML error page instead of ZIP archive' };
        }
        return { isValid: false, reason: 'File is not a valid ZIP archive (missing PK header)' };
      }

      if (!includePreview) {
        fastEntries = await readCentralDirectoryEntriesAsync(fd, stats.size);
      }
    } finally {
      await fd.close();
    }

    let entries: ParsedZipEntry[];
    let zipForPreview: AdmZip | null = null;

    if (fastEntries !== null && !includePreview) {
      entries = fastEntries;
    } else {
      // Async file read (libuv threadpool) rather than synchronous AdmZip(filePath) fs.readFileSync
      const rawBuffer = await fs.promises.readFile(filePath);
      zipForPreview = new AdmZip(rawBuffer);
      const admEntries = zipForPreview.getEntries();
      entries = (admEntries || []).map((e) => ({
        entryName: e.entryName,
        isDirectory: e.isDirectory,
        uncompressedSize: e.header.size,
      }));
    }

    if (entries.length === 0) {
      return { isValid: false, reason: 'ZIP archive contains no entries' };
    }

    // Filter valid image entries (.jpg, '.jpeg', .png, .webp, .avif, .gif, .bmp)
    const validImageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.bmp'];
    const imageEntries = entries.filter((entry) => {
      if (entry.isDirectory) return false;
      const lowerName = entry.entryName.toLowerCase();
      return validImageExtensions.some((ext) => lowerName.endsWith(ext));
    });

    if (imageEntries.length === 0) {
      return { isValid: false, reason: 'ZIP archive contains no recognized image files' };
    }

    // Verify that entries have actual image content (not empty/0-byte placeholders)
    const validEntries = imageEntries.filter((entry) => entry.uncompressedSize > 100);
    if (validEntries.length === 0) {
      return { isValid: false, reason: 'All images inside ZIP archive are empty/zero-byte (corrupted)' };
    }

    // Single-page check (Long-strip webtoons vs scraper placeholder images):
    // A genuine full long-strip webtoon chapter image is large.
    // Scraper error placeholders, watermarks, or failed 1-page captures are typically small.
    if (imageEntries.length === 1) {
      const singleEntry = imageEntries[0]!;
      const entrySize = singleEntry.uncompressedSize;
      if (stats.size < 100 * 1024 || entrySize < 100 * 1024) {
        return {
          isValid: false,
          reason: `Single-page archive is under 100 KB threshold (disk: ${Math.round(
            stats.size / 1024,
          )} KB, entry: ${Math.round(entrySize / 1024)} KB) - likely scraper placeholder or error banner`,
        };
      }
    }

    // Sort image entries numerically/alphabetically to pick Page 1
    imageEntries.sort((a, b) =>
      a.entryName.localeCompare(b.entryName, undefined, { numeric: true, sensitivity: 'base' }),
    );

    const firstEntry = imageEntries[0];
    let firstPageBase64: string | undefined;
    let firstPageFileName: string | undefined;

    if (firstEntry) {
      firstPageFileName = firstEntry.entryName;
      if (includePreview && zipForPreview) {
        try {
          const admFirst = zipForPreview.getEntry(firstEntry.entryName);
          if (admFirst) {
            const entryData = admFirst.getData();
            const lower = firstEntry.entryName.toLowerCase();
            let mime = 'image/jpeg';
            if (lower.endsWith('.png')) mime = 'image/png';
            else if (lower.endsWith('.webp')) mime = 'image/webp';
            else if (lower.endsWith('.avif')) mime = 'image/avif';
            else if (lower.endsWith('.gif')) mime = 'image/gif';

            firstPageBase64 = `data:${mime};base64,${entryData.toString('base64')}`;
          }
        } catch (e: any) {
          // adm-zip can throw "No descriptor present" on streaming ZIPs (e.g. Go archive/zip)
          logger.debug(`Skipped first page base64 preview for ${filePath}: ${e?.message || e}`);
        }
      }
    }

    return {
      isValid: true,
      entryCount: imageEntries.length,
      fileSizeBytes: stats.size,
      firstPageBase64,
      firstPageFileName,
    };
  } catch (err: any) {
    logger.warn(`validateCbzIntegrity failed for ${filePath}: ${err?.message || err}`);
    return { isValid: false, reason: err?.message || 'Corrupt or unreadable ZIP header' };
  }
}
