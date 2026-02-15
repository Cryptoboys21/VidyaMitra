import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      setTimeout(() => setShowBanner(true), 2000);
      // Auto-dismiss after 8 seconds
      const autoDismiss = setTimeout(() => {
        localStorage.setItem('cookie-consent', 'accepted');
        localStorage.setItem('cookie-consent-date', new Date().toISOString());
        setShowBanner(false);
      }, 8000);
      return () => clearTimeout(autoDismiss);
    }
  }, []);

  const acceptCookies = () => {
    localStorage.setItem('cookie-consent', 'accepted');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    setShowBanner(false);
  };

  const rejectCookies = () => {
    localStorage.setItem('cookie-consent', 'rejected');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 px-4 py-2 animate-in slide-in-from-bottom duration-300">
      <div className="max-w-4xl mx-auto flex items-center gap-3 bg-card/95 backdrop-blur-sm border border-border rounded-lg px-4 py-2.5 shadow-lg text-sm">
        <span className="text-muted-foreground flex-1">
          {t('cookies.description') || 'We use cookies to improve your experience.'}
          {' '}
          <button onClick={() => window.open('/privacy', '_blank')} className="underline text-primary hover:text-primary/80">
            {t('cookies.learnMore') || 'Learn more'}
          </button>
        </span>
        <Button size="sm" onClick={acceptCookies} className="h-7 text-xs">
          {t('cookies.accept') || 'Accept'}
        </Button>
        <Button size="sm" variant="ghost" onClick={rejectCookies} className="h-7 px-2">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
