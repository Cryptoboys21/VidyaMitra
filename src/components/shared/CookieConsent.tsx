import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { X, Cookie } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      // Show banner after a short delay for better UX
      setTimeout(() => setShowBanner(true), 2000);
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
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 animate-in slide-in-from-bottom duration-300">
      <Card className="max-w-4xl mx-auto p-6 shadow-2xl bg-card/95 backdrop-blur-sm border-2">
        <div className="flex items-start gap-4">
          <Cookie className="h-8 w-8 text-primary flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold mb-2">
              {t('cookies.title') || 'We use cookies'}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t('cookies.description') || 'We use essential cookies to make our site work. We\'d also like to set analytics cookies to help us improve our website by collecting and reporting information on how you use it. The cookies collect information in a way that does not directly identify anyone.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button 
                onClick={acceptCookies}
                className="bg-gradient-primary hover:opacity-90"
              >
                {t('cookies.accept') || 'Accept All'}
              </Button>
              <Button 
                onClick={rejectCookies}
                variant="outline"
              >
                {t('cookies.reject') || 'Reject Non-Essential'}
              </Button>
              <Button 
                variant="ghost"
                onClick={() => window.open('/privacy', '_blank')}
                className="text-xs"
              >
                {t('cookies.learnMore') || 'Learn More'}
              </Button>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={rejectCookies}
            className="flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
