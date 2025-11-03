/**
 * Platform detection engine
 */

import type { Platform, PlatformConfig } from '@/types';
import { PlatformDetectionError } from '@/types';
import { PLATFORM_CONFIGS, ALL_PLATFORMS } from './platform-configs';
import { logger } from '@/utils/logger';

/**
 * Detect the current platform based on URL
 */
export function detectPlatform(url: string): Platform | null {
  logger.debug(`Detecting platform for URL: ${url}`);

  for (const config of ALL_PLATFORMS) {
    for (const pattern of config.urlPatterns) {
      if (pattern.test(url)) {
        logger.info(`Platform detected: ${config.displayName}`);
        return config.name;
      }
    }
  }

  logger.debug('No platform detected for URL');
  return null;
}

/**
 * Get platform configuration by name
 */
export function getPlatformConfig(platform: Platform): PlatformConfig {
  const config = PLATFORM_CONFIGS[platform];
  if (!config) {
    throw new PlatformDetectionError(`Unknown platform: ${platform}`);
  }
  return config;
}

/**
 * Check if current page is a supported platform
 */
export function isSupportedPlatform(url: string = window.location.href): boolean {
  return detectPlatform(url) !== null;
}

/**
 * Get current platform or throw error
 */
export function getCurrentPlatform(): Platform {
  const platform = detectPlatform(window.location.href);
  if (!platform) {
    throw new PlatformDetectionError('Not on a supported platform');
  }
  return platform;
}

/**
 * Validate platform configuration
 */
export function validatePlatformConfig(config: PlatformConfig): boolean {
  const required = ['name', 'urlPatterns', 'selectors', 'badgeColor', 'displayName'];

  for (const field of required) {
    if (!(field in config)) {
      logger.error(`Platform config missing required field: ${field}`);
      return false;
    }
  }

  const selectorFields = ['inputField', 'submitButton', 'conversationContainer', 'messageElements'];
  for (const field of selectorFields) {
    if (!Array.isArray(config.selectors[field as keyof typeof config.selectors])) {
      logger.error(`Platform config selectors.${field} must be an array`);
      return false;
    }
  }

  return true;
}
