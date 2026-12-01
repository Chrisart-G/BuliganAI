type LogLevel = 'debug' | 'info' | 'warn' | 'error';

class Logger {
  private log(level: LogLevel, message: string, meta?: unknown) {
    const timestamp = new Date().toISOString();
    const prefix = `[BuliganAI][${level.toUpperCase()}][${timestamp}]`;
    if (meta) {
      console.log(`${prefix} ${message}`, meta);
    } else {
      console.log(`${prefix} ${message}`);
    }
  }

  debug(msg: string, meta?: unknown) {
    this.log('debug', msg, meta);
  }

  info(msg: string, meta?: unknown) {
    this.log('info', msg, meta);
  }

  warn(msg: string, meta?: unknown) {
    this.log('warn', msg, meta);
  }

  error(msg: string, meta?: unknown) {
    this.log('error', msg, meta);
  }
}

export const logger = new Logger();
