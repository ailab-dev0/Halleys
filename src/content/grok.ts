/**
 * Grok-specific content script
 */

import { BaseContentScript } from './base-content-script';
import { PLATFORM_CONFIGS } from '@/platform/platform-configs';
import { logger } from '@/utils/logger';

class GrokContentScript extends BaseContentScript {
  constructor() {
    super(PLATFORM_CONFIGS.grok);
  }

  /**
   * Grok-specific initialization if needed
   */
  async initialize(): Promise<void> {
    await super.initialize();
    logger.debug('Grok-specific initialization complete');
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const script = new GrokContentScript();
    void script.initialize();
  });
} else {
  const script = new GrokContentScript();
  void script.initialize();
}
