import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useTranslation } from "@/hooks/useTranslation";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-secondary/5 to-primary/5">
      <div className="text-center space-y-6 p-8">
        <h1 className="text-6xl font-bold text-gradient">{t('notFound.title')}</h1>
        <p className="text-xl text-muted-foreground">{t('notFound.description')}</p>
        <Button asChild className="mt-4">
          <a href="/">{t('notFound.button')}</a>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
