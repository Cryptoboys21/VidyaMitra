import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Shield, CheckCircle2, Users, Sparkles } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export const CTA = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  return (
    <section className="py-24 relative overflow-hidden bg-gradient-to-b from-muted/20 to-background">
      {/* Subtle background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-br from-primary/10 via-secondary/10 to-accent/10 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto">
          {/* Main content grid */}
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left side - Content */}
            <div className="space-y-6 animate-fade-in">
              <div className="inline-block">
                <span className="px-4 py-2 rounded-full bg-destructive/10 text-destructive text-sm font-semibold font-display border border-destructive/20">
                  ⚠️ {t('cta.badge')}
                </span>
              </div>
              
              <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-display leading-tight">
                {t('cta.title')}{" "}
                <span className="text-gradient">{t('cta.titleHighlight')}</span>
              </h2>
              
              <p className="text-lg text-muted-foreground leading-relaxed">
                {t('cta.subtitle')}
              </p>

              {/* Trust indicators */}
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span>{t('cta.freeTrialText')}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>{t('cta.noCreditCard')}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Sparkles className="h-4 w-4 text-secondary" />
                  <span>{t('cta.moneyBackGuarantee')}</span>
                </div>
              </div>

              {/* CTA Button */}
              <div className="pt-4">
                <Button 
                  size="lg" 
                  className="text-base px-8 py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-primary via-secondary to-accent hover:scale-105 group"
                  onClick={() => navigate('/auth')}
                >
                  {t('cta.buttonText')}
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>

              {/* Urgency */}
              <div className="pt-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-destructive bg-destructive/10 px-4 py-2 rounded-full border border-destructive/20">
                  🔥 {t('cta.urgency')}
                </span>
              </div>
            </div>

            {/* Right side - Pricing comparison */}
            <div className="animate-fade-up" style={{ animationDelay: '0.3s' }}>
              <Card className="p-8 bg-card border border-border/50 shadow-xl relative overflow-hidden">
                {/* Decorative corner */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/10 to-transparent rounded-bl-[100px]" />
                
                <div className="space-y-6 relative">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-success/10">
                      <Users className="h-5 w-5 text-success" />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">Join 15,000+ students</span>
                  </div>

                  {/* Pricing comparison */}
                  <div className="space-y-4">
                    {/* LearnAI Price */}
                    <div className="p-5 rounded-xl bg-gradient-to-r from-success/10 to-primary/10 border border-success/20">
                      <p className="text-sm text-muted-foreground mb-1">{t('cta.payLabel')}</p>
                      <p className="text-4xl font-bold text-gradient">{t('hero.newPrice')}</p>
                      <p className="text-sm text-muted-foreground">{t('cta.perMonth')}</p>
                    </div>

                    {/* Others Price */}
                    <div className="p-5 rounded-xl bg-muted/50 border border-border/50">
                      <p className="text-sm text-muted-foreground mb-1">{t('cta.othersLabel')}</p>
                      <p className="text-3xl font-bold text-destructive/70 line-through">₹15,000</p>
                      <p className="text-sm text-muted-foreground">{t('cta.privateTutors')}</p>
                    </div>

                    {/* Savings */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-success/5 border border-success/20">
                      <div>
                        <p className="text-sm text-muted-foreground">{t('cta.saveLabel')}</p>
                        <p className="text-2xl font-bold text-success">99%</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">{t('cta.yearSavings')}</p>
                        <p className="text-lg font-semibold text-foreground">₹1,80,000+</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};