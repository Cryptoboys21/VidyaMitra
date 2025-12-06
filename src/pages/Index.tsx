import React from "react";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { Footer } from "@/components/shared/Footer";
import { Card } from "@/components/ui/card";
import { CTA } from "@/components/landing/CTA";
import { Lightbulb, Rocket, DollarSign, ArrowRight, Star, Sparkles, Shield, Users, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "@/hooks/useTranslation";

const Index = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen">
      <Navigation />
      <main>
        <Hero />
        
        {/* Quick Preview Cards Section */}
        <section className="py-20 relative overflow-hidden bg-gradient-to-b from-background to-muted/10">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
              {/* Try Demo Card - Featured */}
              <Link to="/demo" className="h-full">
                <Card className="h-full group p-6 hover:shadow-lg transition-all duration-500 cursor-pointer hover:-translate-y-1 bg-gradient-to-br from-accent/10 to-primary/10 border border-accent/30">
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-accent to-primary w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105">
                      <Sparkles className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-xl font-bold font-display">{t('index.previewCards.demo.title')}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t('index.previewCards.demo.description')}
                    </p>
                    <div className="flex items-center gap-2 text-accent font-semibold text-sm group-hover:gap-3 transition-all">
                      {t('index.previewCards.demo.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* Features Card */}
              <Link to="/features" className="h-full">
                <Card className="h-full group p-6 hover:shadow-lg transition-all duration-500 cursor-pointer hover:-translate-y-1 bg-card border border-border/50">
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-primary to-secondary w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105">
                      <Lightbulb className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-xl font-bold font-display">{t('index.previewCards.features.title')}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t('index.previewCards.features.description')}
                    </p>
                    <div className="flex items-center gap-2 text-primary font-semibold text-sm group-hover:gap-3 transition-all">
                      {t('index.previewCards.features.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* How It Works Card */}
              <Link to="/how-it-works" className="h-full">
                <Card className="h-full group p-6 hover:shadow-lg transition-all duration-500 cursor-pointer hover:-translate-y-1 bg-card border border-border/50">
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-secondary to-accent w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105">
                      <Rocket className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-xl font-bold font-display">{t('index.previewCards.howItWorks.title')}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t('index.previewCards.howItWorks.description')}
                    </p>
                    <div className="flex items-center gap-2 text-secondary font-semibold text-sm group-hover:gap-3 transition-all">
                      {t('index.previewCards.howItWorks.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* Pricing Card */}
              <Link to="/pricing" className="h-full">
                <Card className="h-full group p-6 hover:shadow-lg transition-all duration-500 cursor-pointer hover:-translate-y-1 bg-gradient-to-br from-primary/10 to-success/10 border border-primary/30">
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-gradient-to-br from-success to-primary w-fit shadow-md group-hover:shadow-lg transition-all duration-500 group-hover:scale-105">
                      <DollarSign className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="text-xl font-bold font-display">{t('index.previewCards.pricing.title')}</h3>
                    <p className="text-sm text-muted-foreground">
                      {t('index.previewCards.pricing.description')}
                    </p>
                    <div className="flex items-center gap-2 text-success font-semibold text-sm group-hover:gap-3 transition-all">
                      {t('index.previewCards.pricing.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          </div>
        </section>

        
        {/* Social Proof Strip - Enhanced */}
        <section className="py-16 bg-card border-y border-border/50">
          <div className="container mx-auto px-4">
            <div className="max-w-6xl mx-auto">
              {/* Trust badges row */}
              <div className="flex flex-wrap justify-center gap-8 mb-10">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="h-4 w-4 text-primary" />
                  <span>Verified Platform</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="h-4 w-4 text-secondary" />
                  <span>Trusted by Parents</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <TrendingUp className="h-4 w-4 text-success" />
                  <span>Proven Results</span>
                </div>
              </div>

              {/* Stats grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Users className="h-5 w-5 text-primary/60" />
                  </div>
                  <p className="text-3xl md:text-4xl font-bold text-gradient">15,000+</p>
                  <p className="text-sm text-muted-foreground">{t('index.socialProof.activeStudents')}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <TrendingUp className="h-5 w-5 text-success/60" />
                  </div>
                  <p className="text-3xl md:text-4xl font-bold text-gradient">92%</p>
                  <p className="text-sm text-muted-foreground">{t('index.socialProof.improvedGrades')}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-1 mb-1">
                    <Sparkles className="h-5 w-5 text-secondary/60" />
                  </div>
                  <p className="text-3xl md:text-4xl font-bold text-gradient">50+</p>
                  <p className="text-sm text-muted-foreground">{t('index.socialProof.countries')}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex gap-1 justify-center mb-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                    ))}
                  </div>
                  <p className="text-3xl md:text-4xl font-bold text-gradient">4.9/5</p>
                  <p className="text-sm text-muted-foreground">{t('index.socialProof.rating')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <CTA />
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;