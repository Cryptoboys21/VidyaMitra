import React from "react";
import { Navigation } from "@/components/landing/Navigation";
import { Hero } from "@/components/landing/Hero";
import { Footer } from "@/components/shared/Footer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CTA } from "@/components/landing/CTA";
import { Lightbulb, Rocket, DollarSign, ArrowRight, Star, Sparkles } from "lucide-react";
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
        <section className="py-20 relative overflow-hidden">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
              {/* Try Demo Card - Featured */}
              <Link to="/demo" className="h-full">
                <Card className="h-full group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-gradient-to-br from-accent/20 to-primary/20 border-2 border-accent">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-accent to-primary w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <Sparkles className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">{t('index.previewCards.demo.title')}</h3>
                    <p className="text-muted-foreground">
                      {t('index.previewCards.demo.description')}
                    </p>
                    <div className="flex items-center gap-2 text-accent font-semibold group-hover:gap-3 transition-all">
                      {t('index.previewCards.demo.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* Features Card */}
              <Link to="/features" className="h-full">
                <Card className="h-full group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-card/80 backdrop-blur">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-primary to-secondary w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <Lightbulb className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">{t('index.previewCards.features.title')}</h3>
                    <p className="text-muted-foreground">
                      {t('index.previewCards.features.description')}
                    </p>
                    <div className="flex items-center gap-2 text-primary font-semibold group-hover:gap-3 transition-all">
                      {t('index.previewCards.features.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* How It Works Card */}
              <Link to="/how-it-works" className="h-full">
                <Card className="h-full group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-card/80 backdrop-blur">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-secondary to-accent w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <Rocket className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">{t('index.previewCards.howItWorks.title')}</h3>
                    <p className="text-muted-foreground">
                      {t('index.previewCards.howItWorks.description')}
                    </p>
                    <div className="flex items-center gap-2 text-secondary font-semibold group-hover:gap-3 transition-all">
                      {t('index.previewCards.howItWorks.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>

              {/* Pricing Card */}
              <Link to="/pricing" className="h-full">
                <Card className="h-full group p-8 hover:shadow-xl transition-all duration-500 cursor-pointer hover:-translate-y-2 bg-gradient-to-br from-primary/10 to-success/10 border-2 border-primary">
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-gradient-to-br from-success to-primary w-fit shadow-soft group-hover:shadow-glow transition-all duration-500 group-hover:scale-110">
                      <DollarSign className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h3 className="text-2xl font-bold font-display">{t('index.previewCards.pricing.title')}</h3>
                    <p className="text-muted-foreground">
                      {t('index.previewCards.pricing.description')}
                    </p>
                    <div className="flex items-center gap-2 text-success font-semibold group-hover:gap-3 transition-all">
                      {t('index.previewCards.pricing.cta')} <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          </div>
        </section>

        
        {/* Social Proof Strip */}
        <section className="py-12 bg-muted/20">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto text-center">
              <div>
                <p className="text-3xl md:text-4xl font-bold text-gradient mb-2">15,000+</p>
                <p className="text-sm text-muted-foreground">{t('index.socialProof.activeStudents')}</p>
              </div>
              <div>
                <p className="text-3xl md:text-4xl font-bold text-gradient mb-2">92%</p>
                <p className="text-sm text-muted-foreground">{t('index.socialProof.improvedGrades')}</p>
              </div>
              <div>
                <p className="text-3xl md:text-4xl font-bold text-gradient mb-2">50+</p>
                <p className="text-sm text-muted-foreground">{t('index.socialProof.countries')}</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="flex gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-5 w-5 fill-primary text-primary" />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">4.9/5 {t('index.socialProof.rating')}</p>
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
