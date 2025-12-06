import { Card } from "@/components/ui/card";
import { Upload, Calendar, GraduationCap, Lock, Unlock, CheckCircle2, BarChart3, ArrowRight, Camera, Smartphone, BookOpen, Trophy } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const stepIcons = [
  { icon: <Camera className="h-7 w-7" />, color: "from-primary to-secondary", illustration: <Smartphone className="h-16 w-16" /> },
  { icon: <Calendar className="h-7 w-7" />, color: "from-secondary to-accent", illustration: <BookOpen className="h-16 w-16" /> },
  { icon: <GraduationCap className="h-7 w-7" />, color: "from-accent to-success", illustration: <Trophy className="h-16 w-16" /> },
  { icon: <BarChart3 className="h-7 w-7" />, color: "from-success to-primary", illustration: <CheckCircle2 className="h-16 w-16" /> }
];

export const HowItWorks = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Subtle background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-5">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-semibold font-display border border-secondary/20">
              🚀 {t('howItWorks.badge')}
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-display animate-fade-up">
            {t('howItWorks.title')}{" "}
            <span className="text-gradient">{t('howItWorks.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('howItWorks.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 relative max-w-7xl mx-auto">
          {/* Connection line */}
          <div className="hidden lg:block absolute top-24 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-primary/20 via-secondary/20 to-success/20" />
          
          {t('howItWorks.steps').map((step: any, index: number) => {
            const iconData = stepIcons[index];
            return (
              <Card 
                key={index}
                className="group relative p-6 overflow-hidden hover:shadow-lg transition-all duration-500 border border-border/50 bg-card hover:-translate-y-1 animate-fade-up"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                {/* Step number badge */}
                <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                  <span className="text-xs font-bold text-muted-foreground">0{index + 1}</span>
                </div>
                
                {/* Decorative illustration */}
                <div className="absolute -bottom-4 -right-4 text-muted/5 group-hover:text-primary/5 transition-colors duration-500">
                  {iconData.illustration}
                </div>
                
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${iconData.color} opacity-0 group-hover:opacity-[0.03] transition-opacity duration-500`} />
                
                <div className="relative space-y-5">
                  {/* Icon */}
                  <div className={`p-3.5 rounded-xl bg-gradient-to-br ${iconData.color} w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105`}>
                    <div className="text-primary-foreground">
                      {iconData.icon}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h3 className="text-lg font-semibold font-display leading-snug pr-10">
                      {step.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                    
                    {/* Visual Flow */}
                    <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
                      <p className="text-xs font-mono text-center text-muted-foreground">{step.visual}</p>
                    </div>

                    <div className="pt-1">
                      <span className="text-xs font-semibold text-success bg-success/10 px-3 py-1.5 rounded-full inline-flex items-center gap-1">
                        ⚡ {step.time}
                      </span>
                    </div>
                  </div>

                  {/* Arrow connector */}
                  {index < 3 && (
                    <div className="hidden lg:flex absolute -right-3 top-20 transform z-20">
                      <div className="p-1.5 rounded-full bg-card border border-border/50 shadow-sm">
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Progressive Learning Visualization */}
        <div className="mt-16 max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: '0.6s' }}>
          <Card className="p-8 bg-card border border-border/50 shadow-lg">
            <h3 className="text-xl font-bold font-display text-center mb-8">
              {t('howItWorks.cycleTitle')}
            </h3>
            
            <div className="grid md:grid-cols-4 gap-4">
              <Card className="p-5 bg-primary/5 border-primary/20 text-center hover:shadow-md transition-all">
                <Lock className="h-8 w-8 mx-auto mb-3 text-primary" />
                <p className="font-semibold text-sm mb-1">{t('howItWorks.cycle.locked')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.lockedDesc')}</p>
              </Card>
              
              <Card className="p-5 bg-secondary/5 border-secondary/20 text-center hover:shadow-md transition-all">
                <GraduationCap className="h-8 w-8 mx-auto mb-3 text-secondary" />
                <p className="font-semibold text-sm mb-1">{t('howItWorks.cycle.learn')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.learnDesc')}</p>
              </Card>
              
              <Card className="p-5 bg-accent/5 border-accent/20 text-center hover:shadow-md transition-all">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-3 text-accent" />
                <p className="font-semibold text-sm mb-1">{t('howItWorks.cycle.test')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.testDesc')}</p>
              </Card>
              
              <Card className="p-5 bg-success/5 border-success/20 text-center hover:shadow-md transition-all">
                <Unlock className="h-8 w-8 mx-auto mb-3 text-success" />
                <p className="font-semibold text-sm mb-1">{t('howItWorks.cycle.unlocked')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.unlockedDesc')}</p>
              </Card>
            </div>
          </Card>
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/5 via-card to-secondary/5 border border-primary/20 shadow-lg">
            <p className="text-xl font-bold font-display mb-2">
              {t('howItWorks.bottomCta')}
            </p>
            <p className="text-muted-foreground mb-3">
              {t('howItWorks.bottomCtaDesc')}
            </p>
            <p className="text-sm text-success font-semibold">
              {t('howItWorks.bottomCtaUrgency')}
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};