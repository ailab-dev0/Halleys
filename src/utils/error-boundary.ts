/**
 * Error boundary utility for catching and handling errors gracefully
 */

import { logger } from './logger';

export type ErrorHandler = (error: Error, context?: string) => void;

/**
 * Default error handler that logs errors
 */
export const defaultErrorHandler: ErrorHandler = (error: Error, context?: string) => {
  const contextMsg = context ? ` [Context: ${context}]` : '';
  logger.error(`Unhandled error${contextMsg}:`, error.message, error.stack);
};

/**
 * Wraps an async function with error handling
 */
export function withErrorBoundary<T extends unknown[], R>(
  fn: (...args: T) => Promise<R>,
  errorHandler: ErrorHandler = defaultErrorHandler,
  context?: string
): (...args: T) => Promise<R | undefined> {
  return async (...args: T): Promise<R | undefined> => {
    try {
      return await fn(...args);
    } catch (error) {
      errorHandler(error as Error, context);
      return undefined;
    }
  };
}

/**
 * Wraps a sync function with error handling
 */
export function withErrorBoundarySync<T extends unknown[], R>(
  fn: (...args: T) => R,
  errorHandler: ErrorHandler = defaultErrorHandler,
  context?: string
): (...args: T) => R | undefined {
  return (...args: T): R | undefined => {
    try {
      return fn(...args);
    } catch (error) {
      errorHandler(error as Error, context);
      return undefined;
    }
  };
}

/**
 * Retry a function with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 100
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxRetries - 1) {
        const delay = initialDelay * Math.pow(2, attempt);
        logger.warn(`Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`, lastError.message);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}
