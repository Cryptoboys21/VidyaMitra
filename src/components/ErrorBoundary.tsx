import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  componentName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorId: string | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorId: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const errorId = `eb_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.setState({ errorId });
    
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
    
    // Log to backend
    this.logErrorToBackend(error, errorInfo, errorId);
  }

  private async logErrorToBackend(error: Error, errorInfo: ErrorInfo, errorId: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      await supabase.functions.invoke('learning-dna-engine', {
        body: {
          action: 'log_errors',
          errors: [{
            error_id: errorId,
            error_type: 'react_error_boundary',
            error_message: error.message,
            error_stack: error.stack,
            component: this.props.componentName || 'Unknown',
            component_stack: errorInfo.componentStack,
            user_id: user?.id,
            url: typeof window !== 'undefined' ? window.location.href : undefined,
            user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            timestamp: new Date().toISOString()
          }]
        }
      });
      
      console.log('[ErrorBoundary] Error logged to backend:', errorId);
    } catch (logError) {
      console.error('[ErrorBoundary] Failed to log error to backend:', logError);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorId: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      
      return (
        <Card className="max-w-lg mx-auto mt-8 border-destructive/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <CardTitle>Something went wrong</CardTitle>
            </div>
            <CardDescription>
              The application encountered an unexpected error. Please try refreshing the page.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {this.state.error && (
              <div className="p-3 bg-muted rounded-md text-sm font-mono overflow-auto max-h-40">
                <p className="text-destructive font-medium">{this.state.error.message}</p>
                {this.state.errorId && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Error ID: {this.state.errorId}
                  </p>
                )}
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={this.handleReset} variant="outline" className="flex-1">
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
              <Button onClick={this.handleReload} className="flex-1">
                Refresh Page
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              If this problem persists, please contact support with the error ID above.
            </p>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
