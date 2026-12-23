import { EventEmitter } from 'node:events';
import type { SystemLog } from '../types.js';

class AppEventBus extends EventEmitter {
  emitLog(log: SystemLog) {
    this.emit(`log:${log.userId}`, log);
    this.emit('log:all', log);
  }
}

export const eventBus = new AppEventBus();
eventBus.setMaxListeners(100);
