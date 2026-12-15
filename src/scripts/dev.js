import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { MongoMemoryServer } from 'mongodb-memory-server';

dotenv.config({ quiet: true });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '../..');
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sarbondu';

const localMatch = mongoUri.match(/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::(\d+))?/);
const isLocalMongo = Boolean(localMatch);
const localPort = localMatch?.[1] ? Number(localMatch[1]) : 27017;

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    socket.setTimeout(500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(false));
  });
}

let mongoServer = null;
let serverProcess = null;
let shuttingDown = false;

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
  }

  if (mongoServer) {
    await mongoServer.stop({ doCleanup: false }).catch(() => {});
  }

  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

if (isLocalMongo && !(await isPortOpen(localPort))) {
  const dbPath = process.env.LOCAL_DB_PATH || path.join(projectRoot, '.mongodb-data');
  fs.mkdirSync(dbPath, { recursive: true });

  mongoServer = await MongoMemoryServer.create({
    instance: {
      port: localPort,
      ip: '127.0.0.1',
      dbPath,
      storageEngine: 'wiredTiger'
    }
  });

  console.log(`Local MongoDB started on port ${localPort} (data: ${dbPath})`);
}

serverProcess = spawn(process.execPath, ['--watch', 'server.js'], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: { ...process.env, MONGO_URI: mongoUri }
});

serverProcess.on('exit', (code) => shutdown(code ?? 0));
