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

class ErrorLoggerService implements ErrorLogger {
  private static instance: ErrorLoggerService;
  private errorQueue: ErrorLogEntry[] = [];
  private flushTimeout: NodeJS.Timeout | null = null;
  private lastFlush: number = 0;
  private readonly BATCH_SIZE = 5;
  private readonly FLUSH_INTERVAL = 5000;
  private readonly MIN_FLUSH_INTERVAL = 2000;

  private constructor() {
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

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        entry.user_id = user.id;
      }
    } catch {
      // Ignore auth errors
    }

    console.error(`[ErrorLogger] ${entry.error_type}:`, errorMessage, context);

    this.errorQueue.push(entry);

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
    const { toast } = await import('sonner');
    const message = userMessage || (error instanceof Error ? error.message : error);
    toast.error(message);
  }

  async trackCritical(error: Error, context: Partial<ErrorLogEntry>): Promise<void> {
    await this.log(error, { ...context, error_type: 'critical_error' });
    await this.flush(true);
  }

  private async flush(sync = false): Promise<void> {
    if (this.flushTimeout) {
      clearTimeout(this.flushTimeout);
      this.flushTimeout = null;
    }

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
      // Persist errors to the error_logs database table
      const rows = entries.map(e => ({
        error_type: e.error_type,
        error_message: e.error_message.substring(0, 2000), // Truncate long messages
        error_stack: e.error_stack?.substring(0, 5000),
        component: e.component,
        action: e.action,
        user_id: e.user_id || null,
        additional_context: e.additional_context || null,
      }));

      const { error } = await supabase.from('error_logs').insert(rows);
      
      if (error) {
        console.error('[ErrorLogger] Failed to persist errors to database:', error);
        // Fallback: re-queue first few entries
        if (entries.length <= 3) {
          this.errorQueue = [...entries, ...this.errorQueue].slice(0, 10);
        }
      }
    } catch (flushError) {
      console.error('[ErrorLogger] Failed to flush errors:', flushError);
      if (entries.length <= 3) {
        this.errorQueue = [...entries, ...this.errorQueue].slice(0, 10);
      }
    }
  }
}

export const errorLogger = ErrorLoggerService.getInstance();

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
