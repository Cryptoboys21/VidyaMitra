import { Button } from "@/components/ui/button";
import { ArrowRight, Building2, Play } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

export const CTA = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            {t('cta.title')} <span className="text-primary">{t('cta.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
            {t('cta.subtitle')}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button 
              size="lg" 
              onClick={() => navigate('/auth')}
              className="text-base px-8 py-6 font-medium group"
            >
              {t('cta.studentParentCta') || "I'm a Student / Parent"}
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/pratibimb')}
              className="text-base px-8 py-6 font-medium"
            >
              <Building2 className="mr-2 h-4 w-4" />
              {t('cta.institutionCta') || "I'm a School / Institute"}
            </Button>
            <Button 
              size="lg" 
              variant="ghost"
              onClick={() => navigate('/demo')}
              className="text-base px-8 py-6 font-medium"
            >
              <Play className="mr-2 h-4 w-4" />
              {t('cta.demoCta') || "See It In Action"}
            </Button>
          </div>

          <p className="text-sm text-muted-foreground mt-6">
            {t('cta.freeTrialText')} • {t('cta.noCreditCard')} • {t('cta.moneyBackGuarantee')}
          </p>
        </div>
      </div>
    </section>
  );
};
