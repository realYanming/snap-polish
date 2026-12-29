declare global {
  interface Window {
    goatcounter?: {
      count?: (vars: {
        path: string;
        title?: string;
        referrer?: string;
        event?: boolean;
      }) => void;
    };
  }
}

/**
 * Safely sends a custom usage event to GoatCounter.
 * Never throws if GoatCounter is blocked, offline, or not yet loaded.
 */
export function trackEvent(path: string, title?: string): void {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof window.goatcounter?.count === 'function'
    ) {
      window.goatcounter.count({
        path,
        title,
        event: true,
      });
    }
  } catch {
    // Ignore analytics errors to avoid disrupting core user flows.
  }
}
