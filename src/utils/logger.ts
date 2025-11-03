/**
 * Development logger with conditional output
 * Only logs in development mode, stripped in production
 */

import type { Logger, LogLevel } from '@/types';

const isDevelopment = process.env.NODE_ENV !== 'production';

class DevelopmentLogger implements Logger {
  private prefix = '[Halleys]';

  private log(level: LogLevel, message: string, ...args: unknown[]): void {
    if (!isDevelopment) return;

    const timestamp = new Date().toISOString();
    const formattedMessage = `${this.prefix} [${level.toUpperCase()}] ${timestamp} - ${message}`;

    switch (level) {
      case 'debug':
        console.debug(formattedMessage, ...args);
        break;
      case 'info':
        console.log(formattedMessage, ...args);
        break;
      case 'warn':
        console.warn(formattedMessage, ...args);
        break;
      case 'error':
        console.error(formattedMessage, ...args);
        break;
    }
  }

  debug(message: string, ...args: unknown[]): void {
    this.log('debug', message, ...args);
  }

  info(message: string, ...args: unknown[]): void {
    this.log('info', message, ...args);
  }

  warn(message: string, ...args: unknown[]): void {
    this.log('warn', message, ...args);
  }

  error(message: string, ...args: unknown[]): void {
    this.log('error', message, ...args);
  }
}

export const logger = new DevelopmentLogger();
