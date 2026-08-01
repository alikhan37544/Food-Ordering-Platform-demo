const timestamp = (): string => new Date().toISOString();

export const logger = {
  info: (message: string, data?: Record<string, unknown>): void => {
    console.log(`[${timestamp()}] INFO: ${message}`, data ? data : "");
  },
  warn: (message: string, data?: Record<string, unknown>): void => {
    console.warn(`[${timestamp()}] WARN: ${message}`, data ? data : "");
  },
  error: (message: string, data?: Record<string, unknown>): void => {
    console.error(`[${timestamp()}] ERROR: ${message}`, data ? data : "");
  },
  debug: (message: string, data?: Record<string, unknown>): void => {
    console.debug(`[${timestamp()}] DEBUG: ${message}`, data ? data : "");
  },
} as const;
