import { supabase } from "@/integrations/supabase/client";

interface ErrorLogEntry {
  error_type: string;
  error_message: string;
  error_stack?: string;
  component?: string;
  action?: string;
  user_id?: string;
  additional_context?: Record<string, any>;
}

interface ErrorLogger {
  log: (error: Error | string, context?: Partial<ErrorLogEntry>) => Promise<void>;
  logAndNotify: (error: Error | string, context?: Partial<ErrorLogEntry>, userMessage?: string) => Promise<void>;
  trackCritical: (error: Error, context: Partial<ErrorLogEntry>) => Promise<void>;
}

// Singleton error logger with batching and rate limiting
class ErrorLoggerService implements ErrorLogger {
  private static instance: ErrorLoggerService;
  private errorQueue: ErrorLogEntry[] = [];
  private flushTimeout: NodeJS.Timeout | null = null;
  private lastFlush: number = 0;
  private readonly BATCH_SIZE = 5;
  private readonly FLUSH_INTERVAL = 5000; // 5 seconds
  private readonly MIN_FLUSH_INTERVAL = 2000; // 2 seconds between flushes

  private constructor() {
    // Flush on page unload
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.flush(true));
    }
  }

  static getInstance(): ErrorLoggerService {
    if (!ErrorLoggerService.instance) {
      ErrorLoggerService.instance = new ErrorLoggerService();
    }
    return ErrorLoggerService.instance;
  }

  async log(error: Error | string, context: Partial<ErrorLogEntry> = {}): Promise<void> {
    const errorMessage = error instanceof Error ? error.message : error;
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    const entry: ErrorLogEntry = {
      error_type: context.error_type || 'runtime_error',
      error_message: errorMessage,
      error_stack: errorStack,
      component: context.component,
      action: context.action,
      additional_context: context.additional_context,
    };

    // Get user ID if available
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        entry.user_id = user.id;
      }
    } catch {
      // Ignore auth errors
    }

    // Console log for development
    console.error(`[ErrorLogger] ${entry.error_type}:`, errorMessage, context);

    // Add to queue
    this.errorQueue.push(entry);

    // Flush if batch size reached or schedule flush
    if (this.errorQueue.length >= this.BATCH_SIZE) {
      this.flush();
    } else if (!this.flushTimeout) {
      this.flushTimeout = setTimeout(() => this.flush(), this.FLUSH_INTERVAL);
    }
  }

  async logAndNotify(
    error: Error | string, 
    context: Partial<ErrorLogEntry> = {}, 
    userMessage?: string
  ): Promise<void> {
    await this.log(error, context);
    
    // Import toast dynamically to avoid circular deps
    const { toast } = await import('sonner');
    const message = userMessage || (error instanceof Error ? error.message : error);
    toast.error(message);
  }

  async trackCritical(error: Error, context: Partial<ErrorLogEntry>): Promise<void> {
    // Critical errors are logged immediately
    await this.log(error, { ...context, error_type: 'critical_error' });
    await this.flush(true); // Force immediate flush
  }

  private async flush(sync = false): Promise<void> {
    if (this.flushTimeout) {
      clearTimeout(this.flushTimeout);
      this.flushTimeout = null;
    }

    // Rate limiting
    const now = Date.now();
    if (!sync && now - this.lastFlush < this.MIN_FLUSH_INTERVAL) {
      this.flushTimeout = setTimeout(() => this.flush(), this.MIN_FLUSH_INTERVAL);
      return;
    }

    if (this.errorQueue.length === 0) return;

    const entries = [...this.errorQueue];
    this.errorQueue = [];
    this.lastFlush = now;

    try {
      // Use sendBeacon for sync (page unload) or fetch for async
      if (sync && typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/track-errors`;
        navigator.sendBeacon(url, JSON.stringify({ errors: entries }));
      } else {
        // Log to learning-dna-engine as error events (leverages existing infrastructure)
        await supabase.functions.invoke('learning-dna-engine', {
          body: {
            action: 'log_errors',
            errors: entries
          }
        });
      }
    } catch (flushError) {
      // If logging fails, re-queue the first few entries
      console.error('[ErrorLogger] Failed to flush errors:', flushError);
      if (entries.length <= 3) {
        this.errorQueue = [...entries, ...this.errorQueue].slice(0, 10);
      }
    }
  }
}

// Export singleton instance
export const errorLogger = ErrorLoggerService.getInstance();

// Convenience function for component error logging
export const logComponentError = (
  componentName: string,
  action: string,
  error: Error | string,
  additionalContext?: Record<string, any>
) => {
  return errorLogger.log(error, {
    component: componentName,
    action,
    additional_context: additionalContext
  });
};

// Wrapper for try-catch blocks with automatic logging
export async function withErrorLogging<T>(
  fn: () => Promise<T>,
  context: { component: string; action: string }
): Promise<T | null> {
  try {
    return await fn();
  } catch (error) {
    await errorLogger.log(error instanceof Error ? error : String(error), context);
    return null;
  }
}
