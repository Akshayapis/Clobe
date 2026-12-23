import { spawn } from 'node:child_process';

const processes = [
  { name: 'API', cmd: 'npm', args: ['run', 'dev:api'], color: '\x1b[36m' },
  { name: 'WEB', cmd: 'npm', args: ['run', 'dev:web'], color: '\x1b[32m' },
];

const reset = '\x1b[0m';
const children = [];

function shutdown(signal) {
  console.log(`\nStopping dev processes (${signal})...`);
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const proc of processes) {
  const child = spawn(proc.cmd, proc.args, { stdio: ['ignore', 'pipe', 'pipe'], shell: false });
  children.push(child);

  const prefix = `${proc.color}[${proc.name}]${reset} `;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split('\n')) {
      if (line.trim()) process.stdout.write(prefix + line + '\n');
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split('\n')) {
      if (line.trim()) process.stderr.write(prefix + line + '\n');
    }
  });
  child.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code}`);
  });
}
