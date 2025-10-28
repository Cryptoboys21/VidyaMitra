import { Navigation } from "@/components/landing/Navigation";
import { Footer } from "@/components/shared/Footer";
import QuickStartDemo from "@/components/landing/QuickStartDemo";
import { useTranslation } from "@/hooks/useTranslation";

const Demo = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-32 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12 space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold">
              {t('demo.header.title')}
              <span className="text-primary"> {t('demo.header.titleHighlight')}</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {t('demo.header.subtitle')}
            </p>
          </div>

          <QuickStartDemo />

          {/* Trust Indicators */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center space-y-2">
              <div className="text-3xl">{t('demo.trustIndicators.safe.icon')}</div>
              <h3 className="font-semibold">{t('demo.trustIndicators.safe.title')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('demo.trustIndicators.safe.description')}
              </p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">{t('demo.trustIndicators.instant.icon')}</div>
              <h3 className="font-semibold">{t('demo.trustIndicators.instant.title')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('demo.trustIndicators.instant.description')}
              </p>
            </div>
            <div className="text-center space-y-2">
              <div className="text-3xl">{t('demo.trustIndicators.real.icon')}</div>
              <h3 className="font-semibold">{t('demo.trustIndicators.real.title')}</h3>
              <p className="text-sm text-muted-foreground">
                {t('demo.trustIndicators.real.description')}
              </p>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Demo;
