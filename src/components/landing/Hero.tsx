import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Clock, ArrowRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";

export const Hero = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { convertPrice } = useCurrency();
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 20,
        y: (e.clientY / window.innerHeight) * 20,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <section className="relative min-h-[600px] md:min-h-[700px] lg:min-h-[800px] flex items-center justify-center overflow-hidden bg-background pt-32">
      {/* Enhanced animated gradient background with mesh effect */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-background via-primary/5 to-secondary/5"
        style={{
          transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
          transition: 'transform 0.3s ease-out'
        }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(var(--primary),0.05),transparent_50%)]" />
      
      {/* Refined floating orbs with better positioning */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-gradient-to-br from-primary/30 to-secondary/20 rounded-full blur-3xl animate-float opacity-60" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-secondary/25 to-accent/20 rounded-full blur-3xl animate-float opacity-50" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-br from-accent/20 to-primary/15 rounded-full blur-3xl animate-float opacity-40" style={{ animationDelay: '4s' }} />

      <div className="container mx-auto px-4 relative z-10 py-12">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Headline with better spacing */}
          <div className="text-center space-y-6 animate-fade-in">
            <div className="inline-block">
              <div className="px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 border border-primary/20 backdrop-blur-sm shadow-soft hover:shadow-lg transition-all duration-300">
                <span className="text-sm font-semibold bg-gradient-primary bg-clip-text text-transparent">
                  {t('hero.badge')}
                </span>
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold font-display leading-[1.1] tracking-tight">
              {t('hero.title')}
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium">
              {t('hero.subtitle')}
            </p>
          </div>

          {/* How It Works - Quick with glass effect */}
          <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: '0.2s' }}>
            <Card variant="glass" className="p-6 hover-lift">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-gradient-to-br from-primary/20 to-primary/10">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold">{t('hero.quickSteps.uploadTitle')}</p>
                  <p className="text-xs text-muted-foreground">{t('hero.quickSteps.uploadTime')}</p>
                </div>
              </div>
            </Card>
            <Card variant="glass" className="p-6 hover-lift" style={{ animationDelay: '0.1s' }}>
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-gradient-to-br from-secondary/20 to-secondary/10">
                  <Clock className="h-6 w-6 text-secondary" />
                </div>
                <div>
                  <p className="font-semibold">{t('hero.quickSteps.timelineTitle')}</p>
                  <p className="text-xs text-muted-foreground">{t('hero.quickSteps.timelineTime')}</p>
                </div>
              </div>
            </Card>
            <Card variant="glass" className="p-6 hover-lift" style={{ animationDelay: '0.2s' }}>
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="p-3 rounded-full bg-gradient-to-br from-accent/20 to-accent/10">
                  <ArrowRight className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <p className="font-semibold">{t('hero.quickSteps.learningTitle')}</p>
                  <p className="text-xs text-muted-foreground">{t('hero.quickSteps.learningTime')}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Value Proposition */}
          <div className="text-center space-y-8 animate-fade-up" style={{ animationDelay: '0.4s' }}>
            <Card className="inline-block p-8 bg-gradient-to-r from-primary/8 to-primary/15 border-2 border-primary/30">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground font-semibold">{t('hero.savingsLabel')}</p>
                <div className="flex items-center justify-center gap-8">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-muted-foreground line-through">{convertPrice(15000)}</p>
                    <p className="text-sm text-muted-foreground">{t('hero.privateTutor')}</p>
                  </div>
                  <ArrowRight className="h-8 w-8 text-primary" />
                  <div className="text-center">
                    <p className="text-5xl font-bold text-gradient">{convertPrice(49)}</p>
                    <p className="text-sm text-foreground font-semibold">{t('hero.learnaiPrice')}</p>
                    <p className="text-xs text-muted-foreground">{t('hero.mostChoose')}</p>
                  </div>
                </div>
                <p className="text-lg text-muted-foreground">
                  {t('hero.yearlySavings')}: <span className="text-primary font-bold">{convertPrice(178800)}</span>
                </p>
              </div>
            </Card>
          </div>

          {/* Enhanced CTA Buttons */}
          <div className="text-center space-y-6 animate-fade-up" style={{ animationDelay: '0.6s' }}>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
              <Button 
                size="lg" 
                onClick={() => navigate('/auth')}
                variant="gradient"
                className="text-base px-10 py-6 font-semibold hover:scale-105 hover-glow group"
              >
                {t('hero.ctaPrimary')}
                <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                size="lg" 
                variant="glass"
                onClick={() => navigate('/auth?redirect=/demo')}
                className="text-base px-10 py-6 font-semibold hover:scale-105"
              >
                {t('hero.ctaSecondary')}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('hero.trustLine')}
            </p>
            
            {/* Product Hunt Badge */}
            <a 
              href="https://www.producthunt.com/products/tripplanner-2?embed=true&utm_source=badge-featured&utm_medium=badge&utm_source=badge-vidyamitra" 
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block transition-transform duration-300 hover:scale-105 hover:-translate-y-1"
            >
              <img 
                src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1047863&theme=light&t=1765230892086" 
                alt="VidyaMitra - AI Powered Adaptive Ed-tech Platform | Product Hunt" 
                width="250" 
                height="54"
                className="w-[250px] h-[54px]"
              />
            </a>
          </div>

          {/* Social Proof */}
          <div className="grid md:grid-cols-4 gap-6 animate-fade-up" style={{ animationDelay: '0.8s' }}>
            {(t('hero.socialProofCards') as any[]).map((card: any, idx: number) => (
              <Card key={idx} variant="glass" className="p-6 text-center hover-lift">
                <p className="text-3xl font-bold text-gradient mb-2">{card.title}</p>
                <p className="text-sm text-muted-foreground">{card.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
