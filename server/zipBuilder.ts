import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio']);
const EXCLUDED_REL_PREFIXES = ['public/assets/aistudio'];
const EXCLUDED_FILES = new Set(['.env', '.DS_Store']);

function collectFiles(
  rootDir: string,
  currentDir: string,
  out: Array<{ relPath: string; fullPath: string }>
): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');

    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue;
      if (EXCLUDED_REL_PREFIXES.some((prefix) => relPath === prefix || relPath.startsWith(`${prefix}/`))) {
        continue;
      }
      collectFiles(rootDir, fullPath, out);
    } else if (entry.isFile()) {
      if (EXCLUDED_FILES.has(entry.name)) continue;
      out.push({ relPath, fullPath });
    }
  }
}

export async function buildProjectZipBuffer(rootDir: string): Promise<Buffer> {
  const files: Array<{ relPath: string; fullPath: string }> = [];
  collectFiles(rootDir, rootDir, files);
  files.sort((a, b) => a.relPath.localeCompare(b.relPath));

  const zip = new JSZip();

  for (const file of files) {
    const raw = fs.readFileSync(file.fullPath);
    const stat = fs.statSync(file.fullPath);
    zip.file(file.relPath, raw, {
      binary: true,
      date: stat.mtime,
      createFolders: true,
      dosPermissions: 0x20,
    });
  }

  return zip.generateAsync({
    type: 'nodebuffer',
    platform: 'DOS',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
