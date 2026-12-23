import type { AppDatabase } from '../types.js';

export interface DataRepository {
  readonly driver: string;
  readonly location: string;
  init(): Promise<void>;
  read(): AppDatabase;
  update<T>(mutator: (db: AppDatabase) => T): Promise<T>;
  flush(): Promise<void>;
}
