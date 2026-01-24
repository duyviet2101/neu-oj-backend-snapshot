import AdmZip from 'adm-zip';
import { BadRequestException, Logger } from '@nestjs/common';

export interface UnzippedFile {
  name: string;
  content: string;
}

function isSafeZipEntryName(name: string): boolean {
  // Normalize path separators
  const normalized = name.replace(/\\/g, '/');

  // Disallow path traversal
  if (
    normalized.includes('../') ||
    normalized.startsWith('../') ||
    normalized.startsWith('/')
  ) {
    return false;
  }

  return true;
}

export function unzipTextFiles(buffer: Buffer): UnzippedFile[] {
  const logger = new Logger('unzipTextFiles');
  const MAX_FILES = 200;
  const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB per file (uncompressed)
  const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10MB total (uncompressed)

  try {
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();
    const fileEntries = entries.filter((e) => !e.isDirectory);

    if (fileEntries.length > MAX_FILES) {
      throw new BadRequestException(
        `ZIP archive contains too many files. Maximum number of files is ${MAX_FILES}.`,
      );
    }

    const files: UnzippedFile[] = [];
    let totalSize = 0;

    for (const entry of fileEntries) {
      if (!isSafeZipEntryName(entry.entryName)) {
        throw new BadRequestException(
          `Invalid file path in ZIP: ${entry.entryName}`,
        );
      }

      const uncompressedSize = entry.header.size;

      if (uncompressedSize > MAX_FILE_SIZE) {
        throw new BadRequestException(
          `File "${entry.entryName}" exceeds size limit. Maximum size is ${MAX_FILE_SIZE} bytes.`,
        );
      }

      totalSize += uncompressedSize;
      if (totalSize > MAX_TOTAL_SIZE) {
        throw new BadRequestException(
          `Total uncompressed size exceeds limit. Maximum size is ${MAX_TOTAL_SIZE} bytes.`,
        );
      }

      const content = entry.getData().toString('utf-8');

      files.push({
        name: entry.entryName,
        content,
      });
    }

    return files;
  } catch (err) {
    if (err instanceof BadRequestException) {
      throw err;
    }

    logger?.error(
      'unzipTextFiles error',
      err instanceof Error ? err.stack : String(err),
    );

    throw new BadRequestException('Invalid or unsupported ZIP file');
  }
}
