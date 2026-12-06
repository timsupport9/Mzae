import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const INCLUDE_DIRS = ['src', 'server', 'public', 'database'];
const INCLUDE_ROOT_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'server.ts',
  'metadata.json',
  '.env.example',
  'README.md',
];

const EXCLUDE_SEGMENTS = new Set([
  'node_modules',
  'dist',
  '.git',
  'data',
  'aistudio',
]);

function walkDir(dir: string, root: string, zip: JSZip): void {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDE_SEGMENTS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walkDir(full, root, zip);
    } else if (!entry.name.endsWith('.zip')) {
      zip.file(rel, fs.readFileSync(full));
    }
  }
}

export async function buildProjectZipBuffer(rootDir = process.cwd()): Promise<Buffer> {
  const zip = new JSZip();

  for (const file of INCLUDE_ROOT_FILES) {
    const full = path.join(rootDir, file);
    if (fs.existsSync(full)) {
      zip.file(file, fs.readFileSync(full));
    }
  }

  for (const dir of INCLUDE_DIRS) {
    walkDir(path.join(rootDir, dir), rootDir, zip);
  }

  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return buf;
}

export async function writePackagedZip(outputPath = path.resolve(process.cwd(), 'public', 'experthub-complete.zip')): Promise<{ path: string; bytes: number; files: number }> {
  const zip = new JSZip();
  const rootDir = process.cwd();
  let count = 0;

  for (const file of INCLUDE_ROOT_FILES) {
    const full = path.join(rootDir, file);
    if (fs.existsSync(full)) {
      zip.file(file, fs.readFileSync(full));
      count += 1;
    }
  }

  const walkCount = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (EXCLUDE_SEGMENTS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(rootDir, full).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        walkCount(full);
      } else if (!entry.name.endsWith('.zip')) {
        zip.file(rel, fs.readFileSync(full));
        count += 1;
      }
    }
  };

  for (const dir of INCLUDE_DIRS) {
    walkCount(path.join(rootDir, dir));
  }

  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, buf);
  return { path: outputPath, bytes: buf.length, files: count };
}
