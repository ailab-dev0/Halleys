/**
 * ChatGPT-specific content script
 */

import { BaseContentScript } from './base-content-script';
import { PLATFORM_CONFIGS } from '@/platform/platform-configs';
import { logger } from '@/utils/logger';

class ChatGPTContentScript extends BaseContentScript {
  constructor() {
    super(PLATFORM_CONFIGS.chatgpt);
  }

  /**
   * ChatGPT-specific initialization if needed
   */
  async initialize(): Promise<void> {
    await super.initialize();
    logger.debug('ChatGPT-specific initialization complete');
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    const script = new ChatGPTContentScript();
    void script.initialize();
  });
} else {
  const script = new ChatGPTContentScript();
  void script.initialize();
}
