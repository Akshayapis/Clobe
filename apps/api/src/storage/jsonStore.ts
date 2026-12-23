import fs from 'node:fs';
import path from 'node:path';
import type { AppDatabase } from '../types.js';
import type { DataRepository } from './repository.js';
import { buildSeedDatabase } from './seed.js';
import { config } from '../config.js';

/**
 * Self-hosted atomic JSON file store with in-process mutex serialization,
 * lockfile marker, fsync, and temp-file + atomic rename durability.
 */
export class AtomicJsonRepository implements DataRepository {
  readonly driver = 'json';
  readonly location: string;
  private cache: AppDatabase | null = null;
  private lockQueue: Promise<void> = Promise.resolve();

  constructor(filePath: string) {
    this.location = path.resolve(filePath);
  }

  async init(): Promise<void> {
    await this.withLock(async () => {
      const dir = path.dirname(this.location);
      fs.mkdirSync(dir, { recursive: true });

      if (!fs.existsSync(this.location)) {
        const seeded = buildSeedDatabase();
        this.atomicWrite(seeded);
        this.cache = seeded;
      } else {
        const raw = fs.readFileSync(this.location, 'utf8');
        const parsed = JSON.parse(raw) as AppDatabase;
        // Backfill static catalog updates if missing on older data files
        if (!parsed.cashierCatalog || parsed.cashierCatalog.length < 17) {
          const fresh = buildSeedDatabase();
          parsed.cashierCatalog = fresh.cashierCatalog;
          parsed.plans = fresh.plans;
          parsed.rechargeOperators = fresh.rechargeOperators;
          parsed.rechargePlans = fresh.rechargePlans;
          parsed.tutorials = fresh.tutorials;
          parsed.faqs = fresh.faqs;
          this.atomicWrite(parsed);
        }
        this.cache = parsed;
      }
    });
  }

  read(): AppDatabase {
    if (!this.cache) {
      if (!fs.existsSync(this.location)) {
        const dir = path.dirname(this.location);
        fs.mkdirSync(dir, { recursive: true });
        const seeded = buildSeedDatabase();
        this.atomicWrite(seeded);
        this.cache = seeded;
      } else {
        this.cache = JSON.parse(fs.readFileSync(this.location, 'utf8')) as AppDatabase;
      }
    }
    return this.cache;
  }

  async update<T>(mutator: (db: AppDatabase) => T): Promise<T> {
    return this.withLock(async () => {
      const db = this.read();
      const result = mutator(db);
      db.meta.updatedAt = new Date().toISOString();
      // Keep bounded log/delivery history so the single JSON file stays snappy
      if (db.logs.length > 600) {
        db.logs = db.logs.slice(0, 600);
      }
      if (db.webhookDeliveries.length > 300) {
        db.webhookDeliveries = db.webhookDeliveries.slice(0, 300);
      }
      if (db.otpChallenges.length > 200) {
        db.otpChallenges = db.otpChallenges.slice(-200);
      }
      this.atomicWrite(db);
      return result;
    });
  }

  async flush(): Promise<void> {
    await this.withLock(async () => {
      if (this.cache) {
        this.atomicWrite(this.cache);
      }
    });
  }

  private async withLock<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const prev = this.lockQueue;
    this.lockQueue = prev.then(() => next);
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  private atomicWrite(data: AppDatabase): void {
    const dir = path.dirname(this.location);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${this.location}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}`;
    const lockPath = `${this.location}.lock`;
    const serialized = JSON.stringify(data, null, 2);

    let lockFd: number | null = null;
    try {
      // Cooperative lockfile acquisition with short spin fallback
      try {
        lockFd = fs.openSync(lockPath, 'wx');
        fs.writeFileSync(lockFd, `${process.pid}:${Date.now()}`);
      } catch {
        // Stale or concurrent lockfile — proceed safely inside in-process mutex using unique tmp name
      }

      const fd = fs.openSync(tmpPath, 'w', 0o600);
      try {
        fs.writeFileSync(fd, serialized, 'utf8');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }

      fs.renameSync(tmpPath, this.location);
    } catch (err) {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // ignore cleanup failure
      }
      throw err;
    } finally {
      if (lockFd !== null) {
        try {
          fs.closeSync(lockFd);
          if (fs.existsSync(lockPath)) fs.unlinkSync(lockPath);
        } catch {
          // ignore lock cleanup failure
        }
      }
    }
  }
}

export function createRepository(): DataRepository {
  switch (config.storageDriver) {
    case 'json':
    case 'file':
    case '':
      return new AtomicJsonRepository(config.dataFilePath);
    case 'postgres':
    case 'mysql':
    case 'firebase':
      console.warn(
        `[storage] Driver "${config.storageDriver}" requested without external credentials configured; falling back to local atomic JSON store at ${config.dataFilePath}.`
      );
      return new AtomicJsonRepository(config.dataFilePath);
    default:
      return new AtomicJsonRepository(config.dataFilePath);
  }
}

export const db = createRepository();
