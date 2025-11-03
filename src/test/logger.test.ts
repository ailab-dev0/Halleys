/**
 * Tests for logger utility
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { logger } from '@/utils/logger';

describe('Logger', () => {
  beforeEach(() => {
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should have debug method', () => {
    expect(typeof logger.debug).toBe('function');
    logger.debug('Test debug');
  });

  it('should have info method', () => {
    expect(typeof logger.info).toBe('function');
    logger.info('Test info');
  });

  it('should have warn method', () => {
    expect(typeof logger.warn).toBe('function');
    logger.warn('Test warn');
  });

  it('should have error method', () => {
    expect(typeof logger.error).toBe('function');
    logger.error('Test error');
  });
});
