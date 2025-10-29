import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface AnalyticsEvent {
  event: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  userId?: string;
}

class Analytics {
  private static instance: Analytics;
  private sessionId: string;
  private events: AnalyticsEvent[] = [];

  private constructor() {
    this.sessionId = this.generateSessionId();
  }

  static getInstance(): Analytics {
    if (!Analytics.instance) {
      Analytics.instance = new Analytics();
    }
    return Analytics.instance;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  track(event: string, data: Partial<AnalyticsEvent>) {
    const analyticsEvent: AnalyticsEvent = {
      event,
      category: data.category || 'general',
      action: data.action || event,
      label: data.label,
      value: data.value,
      userId: data.userId,
    };

    this.events.push(analyticsEvent);
    
    // Store in localStorage for persistence
    const stored = localStorage.getItem('analytics_events') || '[]';
    const allEvents = JSON.parse(stored);
    allEvents.push({
      ...analyticsEvent,
      timestamp: new Date().toISOString(),
      sessionId: this.sessionId,
      url: window.location.href,
      referrer: document.referrer,
    });
    
    // Keep only last 100 events
    if (allEvents.length > 100) {
      allEvents.shift();
    }
    
    localStorage.setItem('analytics_events', JSON.stringify(allEvents));

    // Send to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Analytics:', analyticsEvent);
    }
  }

  pageView(path: string, title: string) {
    this.track('page_view', {
      category: 'navigation',
      action: 'page_view',
      label: `${title} (${path})`,
    });
  }

  signUp(method: string = 'email') {
    this.track('sign_up', {
      category: 'user',
      action: 'sign_up',
      label: method,
    });
  }

  login(method: string = 'email') {
    this.track('login', {
      category: 'user',
      action: 'login',
      label: method,
    });
  }

  questionAsked(subject: string, userId?: string) {
    this.track('question_asked', {
      category: 'engagement',
      action: 'ask_question',
      label: subject,
      userId,
    });
  }

  demoCompleted(userId?: string) {
    this.track('demo_completed', {
      category: 'conversion',
      action: 'demo_complete',
      userId,
    });
  }

  subscriptionStart(plan: string, userId?: string) {
    this.track('subscription_start', {
      category: 'revenue',
      action: 'subscribe',
      label: plan,
      userId,
    });
  }

  featureUsed(featureName: string, userId?: string) {
    this.track('feature_used', {
      category: 'engagement',
      action: 'use_feature',
      label: featureName,
      userId,
    });
  }

  error(errorMessage: string, errorLocation: string) {
    this.track('error', {
      category: 'error',
      action: 'error_occurred',
      label: `${errorLocation}: ${errorMessage}`,
    });
  }
}

export const analytics = Analytics.getInstance();

// Hook for page view tracking
export function usePageTracking() {
  const location = useLocation();

  useEffect(() => {
    const title = document.title;
    analytics.pageView(location.pathname, title);
  }, [location]);
}

export default analytics;
