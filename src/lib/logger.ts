type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogMeta {
  [key: string]: unknown;
}

const isSilentTest = process.env.NODE_ENV === 'test';
const isProd = process.env.NODE_ENV === 'production';

function emit(level: LogLevel, message: string, meta?: LogMeta): void {
  if (isSilentTest && level !== 'error') return;
  if (isProd && (level === 'debug' || level === 'info')) return;

  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta } : {}),
  };

  if (level === 'error') {
    console.error(JSON.stringify(entry));
    return;
  }
  if (level === 'warn') {
    console.warn(JSON.stringify(entry));
    return;
  }
  console.info(JSON.stringify(entry));
}

/**
 * Structured application logger suppressing verbose noise in production and test suites.
 */
export const logger = {
  debug: (message: string, meta?: LogMeta) => emit('debug', message, meta),
  info: (message: string, meta?: LogMeta) => emit('info', message, meta),
  warn: (message: string, meta?: LogMeta) => emit('warn', message, meta),
  error: (message: string, meta?: LogMeta) => emit('error', message, meta),
};
