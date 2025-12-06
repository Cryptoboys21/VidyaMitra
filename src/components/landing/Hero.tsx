import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Upload, Clock, ArrowRight, BookOpen, GraduationCap, Trophy, CheckCircle2, Shield, Users } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

export const Hero = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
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
    <section className="relative min-h-[600px] md:min-h-[700px] lg:min-h-[850px] flex items-center justify-center overflow-hidden bg-background pt-32">
      {/* Enhanced background with educational pattern */}
      <div 
        className="absolute inset-0 bg-gradient-to-br from-background via-primary/3 to-secondary/3"
        style={{
          transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
          transition: 'transform 0.3s ease-out'
        }}
      />
      
      {/* Subtle grid pattern overlay */}
      <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.03]" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }} />
      
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(var(--primary),0.03),transparent_50%)]" />
      
      {/* Refined floating elements with educational icons */}
      <div className="absolute top-1/4 left-1/6 w-16 h-16 bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl blur-sm animate-float opacity-60 flex items-center justify-center">
        <BookOpen className="h-8 w-8 text-primary/30" />
      </div>
      <div className="absolute bottom-1/3 right-1/6 w-20 h-20 bg-gradient-to-br from-secondary/10 to-accent/10 rounded-2xl blur-sm animate-float opacity-50 flex items-center justify-center" style={{ animationDelay: '2s' }}>
        <GraduationCap className="h-10 w-10 text-secondary/30" />
      </div>
      <div className="absolute top-1/3 right-1/4 w-14 h-14 bg-gradient-to-br from-accent/10 to-success/10 rounded-2xl blur-sm animate-float opacity-40 flex items-center justify-center" style={{ animationDelay: '4s' }}>
        <Trophy className="h-7 w-7 text-accent/30" />
      </div>

      <div className="container mx-auto px-4 relative z-10 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Main content grid - Left content, Right visual */}
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left side - Content */}
            <div className="space-y-8 animate-fade-in">
              <div className="inline-block">
                <div className="px-5 py-2.5 rounded-full bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 border border-primary/20 backdrop-blur-sm shadow-soft">
                  <span className="text-sm font-semibold bg-gradient-primary bg-clip-text text-transparent flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    {t('hero.badge')}
                  </span>
                </div>
              </div>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display leading-[1.1] tracking-tight">
                {t('hero.title')}
              </h1>
              
              <p className="text-lg md:text-xl text-muted-foreground max-w-xl leading-relaxed font-medium">
                {t('hero.subtitle')}
              </p>

              {/* Trust indicators */}
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div 
                        key={i} 
                        className="w-8 h-8 rounded-full border-2 border-background bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center"
                      >
                        <Users className="h-3.5 w-3.5 text-primary" />
                      </div>
                    ))}
                  </div>
                  <span className="text-sm text-muted-foreground font-medium">15,000+ students</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="w-4 h-4 rounded-sm bg-primary/90 flex items-center justify-center">
                      <span className="text-[10px] text-primary-foreground">★</span>
                    </div>
                  ))}
                  <span className="text-sm text-muted-foreground font-medium ml-1">4.9/5</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-start gap-4 pt-4">
                <Button 
                  size="lg" 
                  onClick={() => navigate('/auth')}
                  variant="gradient"
                  className="text-base px-8 py-6 font-semibold hover:scale-105 hover-glow group"
                >
                  {t('hero.ctaPrimary')}
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
                <Button 
                  size="lg" 
                  variant="glass"
                  onClick={() => navigate('/auth?redirect=/demo')}
                  className="text-base px-8 py-6 font-semibold hover:scale-105"
                >
                  {t('hero.ctaSecondary')}
                </Button>
              </div>
              
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-success" />
                {t('hero.trustLine')}
              </p>
            </div>

            {/* Right side - App Mockup Visual */}
            <div className="relative animate-fade-up hidden lg:block" style={{ animationDelay: '0.3s' }}>
              {/* Device frame */}
              <div className="relative">
                {/* Glow effect behind device */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/15 to-accent/20 rounded-3xl blur-3xl scale-95" />
                
                {/* Main device mockup */}
                <div className="relative bg-gradient-to-br from-card to-muted rounded-2xl border border-border/50 shadow-2xl overflow-hidden">
                  {/* Browser bar */}
                  <div className="bg-muted/80 px-4 py-3 flex items-center gap-3 border-b border-border/50">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-destructive/60" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                      <div className="w-3 h-3 rounded-full bg-success/60" />
                    </div>
                    <div className="flex-1 bg-background/50 rounded-md px-3 py-1.5 text-xs text-muted-foreground">
                      learnai.app/dashboard
                    </div>
                  </div>
                  
                  {/* App content mockup */}
                  <div className="p-6 space-y-4 bg-card">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                          <GraduationCap className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div>
                          <div className="h-3 w-24 bg-foreground/80 rounded" />
                          <div className="h-2 w-16 bg-muted-foreground/40 rounded mt-1.5" />
                        </div>
                      </div>
                      <div className="px-3 py-1.5 bg-success/10 text-success text-xs font-medium rounded-full">
                        92% Progress
                      </div>
                    </div>
                    
                    {/* Subject cards */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { name: 'Mathematics', progress: 85, color: 'from-primary to-secondary' },
                        { name: 'Physics', progress: 72, color: 'from-secondary to-accent' },
                        { name: 'Chemistry', progress: 68, color: 'from-accent to-success' },
                        { name: 'Biology', progress: 91, color: 'from-success to-primary' },
                      ].map((subject, i) => (
                        <div key={i} className="p-3 rounded-xl bg-muted/50 border border-border/30 space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-medium">{subject.name}</span>
                            <span className="text-[10px] text-muted-foreground">{subject.progress}%</span>
                          </div>
                          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                            <div 
                              className={`h-full bg-gradient-to-r ${subject.color} rounded-full`}
                              style={{ width: `${subject.progress}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Activity indicator */}
                    <div className="flex items-center gap-2 pt-2">
                      <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                      <span className="text-xs text-muted-foreground">Learning in progress...</span>
                    </div>
                  </div>
                </div>
                
                {/* Floating achievement badge */}
                <div className="absolute -top-4 -right-4 bg-card border border-border/50 rounded-xl p-3 shadow-lg animate-float" style={{ animationDelay: '1s' }}>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                      <Trophy className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold">Achievement!</div>
                      <div className="text-[10px] text-muted-foreground">Chapter Master</div>
                    </div>
                  </div>
                </div>
                
                {/* Floating progress indicator */}
                <div className="absolute -bottom-3 -left-3 bg-card border border-border/50 rounded-xl p-3 shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-success to-primary flex items-center justify-center">
                      <CheckCircle2 className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-success">+15 Topics</div>
                      <div className="text-[10px] text-muted-foreground">This week</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* How It Works - Quick with glass effect */}
          <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto mt-16 lg:mt-20 animate-fade-up" style={{ animationDelay: '0.4s' }}>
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
          <div className="text-center space-y-8 mt-16 animate-fade-up" style={{ animationDelay: '0.5s' }}>
            <Card className="inline-block p-8 bg-gradient-to-r from-primary/5 via-card to-primary/5 border border-primary/20 shadow-lg">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground font-semibold">{t('hero.savingsLabel')}</p>
                <div className="flex items-center justify-center gap-8">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-muted-foreground line-through">{t('hero.oldPrice')}</p>
                    <p className="text-sm text-muted-foreground">{t('hero.privateTutor')}</p>
                  </div>
                  <ArrowRight className="h-8 w-8 text-primary" />
                  <div className="text-center">
                    <p className="text-5xl font-bold text-gradient">{t('hero.newPrice')}</p>
                    <p className="text-sm text-foreground font-semibold">{t('hero.learnaiPrice')}</p>
                    <p className="text-xs text-muted-foreground">{t('hero.mostChoose')}</p>
                  </div>
                </div>
                <p className="text-lg text-muted-foreground">
                  {t('hero.yearlySavings')}: <span className="text-primary font-bold">{t('hero.yearlySavingsAmount')}</span>
                </p>
              </div>
            </Card>
          </div>

          {/* Social Proof */}
          <div className="grid md:grid-cols-4 gap-6 mt-12 animate-fade-up" style={{ animationDelay: '0.6s' }}>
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