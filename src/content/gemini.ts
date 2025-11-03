/**
 * Gemini-specific content script
 */

import { BaseContentScript } from './base-content-script';
import { PLATFORM_CONFIGS } from '@/platform/platform-configs';
import { logger } from '@/utils/logger';

class GeminiContentScript extends BaseContentScript {
  constructor() {
    super(PLATFORM_CONFIGS.gemini);
  }

  /**
   * Gemini-specific initialization if needed
   */
  async initialize(): Promise<void> {
    await super.initialize();
    logger.debug('Gemini-specific initialization complete');
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const script = new GeminiContentScript();
    void script.initialize();
  });
} else {
  const script = new GeminiContentScript();
  void script.initialize();
}
