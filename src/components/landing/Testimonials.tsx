import { Card } from "@/components/ui/card";
import { Star, Quote, User, Shield, TrendingUp } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

const avatarColors = [
  "from-primary to-secondary",
  "from-secondary to-accent", 
  "from-accent to-success",
  "from-success to-primary",
  "from-primary to-accent",
  "from-secondary to-success"
];

export const Testimonials = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-24 relative overflow-hidden bg-gradient-to-b from-background to-muted/20">
      {/* Subtle decorative elements */}
      <div className="absolute top-20 left-10 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-10 w-40 h-40 bg-secondary/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-5">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display border border-success/20 flex items-center gap-2 mx-auto w-fit">
              <Shield className="h-4 w-4" />
              {t('testimonials.badge')}
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold font-display animate-fade-up">
            {t('testimonials.title')}{" "}
            <span className="text-gradient">{t('testimonials.titleHighlight')}</span>
          </h2>
          <p className="text-lg text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('testimonials.subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {t('testimonials.cards').map((testimonial: any, index: number) => (
            <Card 
              key={index}
              className="p-6 relative overflow-hidden hover:shadow-lg transition-all duration-500 bg-card border border-border/50 hover:-translate-y-1 animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Quote Icon - subtle */}
              <div className="absolute top-4 right-4 opacity-5">
                <Quote className="h-12 w-12" />
              </div>

              <div className="relative space-y-4">
                {/* Author with avatar */}
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${avatarColors[index % avatarColors.length]} flex items-center justify-center shadow-md`}>
                    <User className="h-6 w-6 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  </div>
                  <div className="ml-auto">
                    <div className="px-2 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
                      {testimonial.type === "Parent" ? `👨‍👩‍👧‍👦 ${t('testimonials.typeParent')}` : `🎓 ${t('testimonials.typeStudent')}`}
                    </div>
                  </div>
                </div>

                {/* Rating */}
                <div className="flex gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-foreground leading-relaxed">
                  "{testimonial.quote}"
                </p>

                {/* Improvement Badge */}
                <div className="flex items-center gap-2 pt-2">
                  <TrendingUp className="h-4 w-4 text-success" />
                  <span className="text-success text-sm font-medium">
                    {testimonial.improvement}
                  </span>
                </div>

                {/* Location */}
                <div className="pt-2 border-t border-border/50">
                  <p className="text-xs text-muted-foreground">{testimonial.location}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Trust Indicators */}
        <div className="mt-16 text-center animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/5 via-card to-secondary/5 border border-primary/20 shadow-lg">
            <p className="text-2xl font-bold font-display mb-2">
              {t('testimonials.bottomCta')}
            </p>
            <p className="text-muted-foreground mb-4">
              {t('testimonials.bottomCtaDesc')}
            </p>
            <div className="flex items-center justify-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-success" />
                <span className="text-success font-semibold">{t('testimonials.bottomCtaStat')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Verified Reviews</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};