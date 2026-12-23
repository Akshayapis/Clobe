import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const outFile = path.resolve(process.cwd(), 'gurupay-gateway-clone.zip');
if (fs.existsSync(outFile)) fs.unlinkSync(outFile);

const excludes = [
  'node_modules/*',
  '*/node_modules/*',
  'apps/*/node_modules/*',
  '.git/*',
  '*/.git/*',
  '__pycache__/*',
  '*.pyc',
  '.env',
  '.env.local',
  'storage/data/app_data.json',
  'storage/data/app_data.json.*',
  'storage/data/*.lock',
  'gurupay-gateway-clone.zip',
  '*.zip',
  'apps/*/dist/*',
  '.vite/*',
];

const args = ['-r', '-q', outFile, '.', '-x', ...excludes];
execFileSync('zip', args, { stdio: 'inherit' });

const hash = crypto.createHash('sha256').update(fs.readFileSync(outFile)).digest('hex');
const size = fs.statSync(outFile).size;
console.log(`\n📦 Created ${path.basename(outFile)}`);
console.log(`   Path:     ${outFile}`);
console.log(`   Size:     ${(size / 1024).toFixed(1)} KB (${size} bytes)`);
console.log(`   SHA-256:  ${hash}\n`);

execFileSync('unzip', ['-t', outFile], { stdio: 'inherit' });
