import { Card } from "@/components/ui/card";
import { Upload, Calendar, GraduationCap, Lock, Unlock, CheckCircle2, BarChart3, ArrowRight, Camera } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const stepIcons = [
  { icon: <Camera className="h-8 w-8" />, color: "from-primary to-secondary", number: "01" },
  { icon: <Calendar className="h-8 w-8" />, color: "from-secondary to-accent", number: "02" },
  { icon: <GraduationCap className="h-8 w-8" />, color: "from-accent to-success", number: "03" },
  { icon: <BarChart3 className="h-8 w-8" />, color: "from-success to-primary", number: "04" }
];

export const HowItWorks = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-secondary/10 text-secondary text-sm font-semibold font-display">
              🚀 {t('howItWorks.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('howItWorks.title')}{" "}
            <span className="text-gradient">{t('howItWorks.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('howItWorks.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 relative max-w-7xl mx-auto">
          {/* Connection lines */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-primary via-secondary to-success opacity-20" style={{ transform: 'translateY(-50%)' }} />
          
          {t('howItWorks.steps').map((step: any, index: number) => {
            const iconData = stepIcons[index];
            return (
              <Card 
                key={index}
                className="group relative p-8 overflow-hidden hover:shadow-xl transition-all duration-500 border-0 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                <div className="absolute top-0 right-0 text-[140px] font-bold opacity-5 leading-none font-display select-none">
                  {iconData.number}
                </div>
                
                {/* Gradient overlay */}
                <div className={`absolute inset-0 bg-gradient-to-br ${iconData.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                
                <div className="relative space-y-6">
                  <div className={`p-4 rounded-xl bg-gradient-to-br ${iconData.color} w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110`}>
                    <div className="text-primary-foreground">
                      {iconData.icon}
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10">
                      <span className="text-xs font-semibold text-primary font-display">Step {iconData.number}</span>
                    </div>
                    <h3 className="text-xl font-semibold font-display leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                    
                    {/* Visual Flow */}
                    <div className="p-3 rounded-lg bg-muted/50 border">
                      <p className="text-xs font-mono text-center">{step.visual}</p>
                    </div>

                    <div className="pt-2">
                      <span className="text-xs font-semibold text-success bg-success/10 px-3 py-1 rounded-full">
                        ⚡ {step.time}
                      </span>
                    </div>
                  </div>

                  {index < 3 && (
                    <div className="hidden lg:flex absolute -right-3 top-1/2 transform -translate-y-1/2 z-20">
                      <div className="p-2 rounded-full bg-background shadow-soft">
                        <ArrowRight className="h-4 w-4 text-primary animate-pulse" />
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Progressive Learning Visualization */}
        <div className="mt-20 max-w-4xl mx-auto animate-fade-up" style={{ animationDelay: '0.6s' }}>
          <Card className="p-8 bg-card/80 backdrop-blur">
            <h3 className="text-2xl font-bold font-display text-center mb-8">
              {t('howItWorks.cycleTitle')}
            </h3>
            
            <div className="grid md:grid-cols-4 gap-4">
              <Card className="p-6 bg-primary/5 border-primary/20 text-center">
                <Lock className="h-8 w-8 mx-auto mb-3 text-primary" />
                <p className="font-semibold mb-2">{t('howItWorks.cycle.locked')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.lockedDesc')}</p>
              </Card>
              
              <Card className="p-6 bg-secondary/5 border-secondary/20 text-center">
                <GraduationCap className="h-8 w-8 mx-auto mb-3 text-secondary" />
                <p className="font-semibold mb-2">{t('howItWorks.cycle.learn')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.learnDesc')}</p>
              </Card>
              
              <Card className="p-6 bg-accent/5 border-accent/20 text-center">
                <CheckCircle2 className="h-8 w-8 mx-auto mb-3 text-accent" />
                <p className="font-semibold mb-2">{t('howItWorks.cycle.test')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.testDesc')}</p>
              </Card>
              
              <Card className="p-6 bg-success/5 border-success/20 text-center">
                <Unlock className="h-8 w-8 mx-auto mb-3 text-success" />
                <p className="font-semibold mb-2">{t('howItWorks.cycle.unlocked')}</p>
                <p className="text-xs text-muted-foreground">{t('howItWorks.cycle.unlockedDesc')}</p>
              </Card>
            </div>
          </Card>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
            <p className="text-2xl font-bold font-display mb-2">
              {t('howItWorks.bottomCta')}
            </p>
            <p className="text-muted-foreground mb-4">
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
