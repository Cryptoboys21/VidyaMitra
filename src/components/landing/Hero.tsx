import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Dna, Building2, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

export const Hero = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section className="relative min-h-[calc(100vh-80px)] flex items-center justify-center pt-20 pb-16">
      {/* Subtle grid background */}
      <div className="absolute inset-0 bg-muted/30" />
      <div className="absolute inset-0 bg-[linear-gradient(hsl(var(--primary)/0.03)_1px,transparent_1px),linear-gradient(90deg,hsl(var(--primary)/0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto">
          {/* Main content */}
          <div className="text-center space-y-8">
            {/* Badge */}
            <div className="animate-slide-up">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-semibold">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                {t('hero.badge')}
              </span>
            </div>

            {/* Headline */}
            <div className="space-y-4 animate-slide-up stagger-1">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1]">
                {t('hero.title')}
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                {t('hero.subtitle')}
              </p>
            </div>

            {/* Feature Pills */}
            <div className="flex flex-wrap justify-center gap-3 animate-slide-up stagger-2">
              <div className="feature-pill">
                <Shield className="h-4 w-4 text-primary" />
                <span>{t('hero.featurePills.adaptsToYou')}</span>
              </div>
              <div className="feature-pill">
                <Dna className="h-4 w-4 text-primary" />
                <span>{t('hero.featurePills.voiceEnabled')}</span>
              </div>
              <div className="feature-pill">
                <Users className="h-4 w-4 text-primary" />
                <span>{t('hero.featurePills.realProgress')}</span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up stagger-3">
              <Button 
                size="lg" 
                onClick={() => navigate('/auth')}
                className="text-base px-8 py-6 font-medium group"
              >
                {t('hero.cta')}
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate('/pratibimb')}
                className="text-base px-8 py-6 font-medium"
              >
                <Building2 className="mr-2 h-4 w-4" />
                {t('hero.forInstitutions') || 'For Institutions'}
              </Button>
            </div>

            {/* Trust line */}
            <p className="text-sm text-muted-foreground animate-slide-up stagger-4">
              {t('hero.trustLine')}
            </p>
          </div>

          {/* Stats Grid */}
          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 animate-slide-up stagger-5">
            <div className="text-center p-4">
              <p className="text-2xl md:text-4xl font-bold text-foreground">3</p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{t('hero.stats.alwaysAvailable')}</p>
            </div>
            <div className="text-center p-4">
              <p className="text-2xl md:text-4xl font-bold text-foreground">28+</p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{t('hero.stats.subjectExperts')}</p>
            </div>
            <div className="text-center p-4">
              <p className="text-2xl md:text-4xl font-bold text-foreground">35+</p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{t('hero.stats.gradeImprovement')}</p>
            </div>
            <div className="text-center p-4">
              <p className="text-2xl md:text-4xl font-bold text-accent font-semibold">₹49</p>
              <p className="text-xs md:text-sm text-muted-foreground mt-1">{t('hero.stats.perMonth')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
