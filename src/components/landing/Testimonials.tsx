import { Card } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";


export const Testimonials = () => {
  const { t } = useTranslation();
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display">
              ⭐ {t('testimonials.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('testimonials.title')}{" "}
            <span className="text-gradient">{t('testimonials.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('testimonials.subtitle')}
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {t('testimonials.cards').map((testimonial: any, index: number) => (
            <Card 
              key={index}
              className="p-8 relative overflow-hidden hover:shadow-xl transition-all duration-500 bg-card/80 backdrop-blur hover:-translate-y-2 animate-fade-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {/* Quote Icon */}
              <div className="absolute top-4 right-4 opacity-10">
                <Quote className="h-16 w-16" />
              </div>

              <div className="relative space-y-4">
                {/* Rating */}
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>

                {/* Quote */}
                <p className="text-sm text-foreground leading-relaxed italic">
                  "{testimonial.quote}"
                </p>

                {/* Improvement Badge */}
                <div className="inline-block px-3 py-1 rounded-full bg-success/10 text-success text-xs font-semibold">
                  {testimonial.improvement}
                </div>

                {/* Author */}
                <div className="pt-4 border-t space-y-1">
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  <p className="text-xs text-muted-foreground">{testimonial.location}</p>
                  <div className="inline-block px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                    {testimonial.type === "Parent" ? `👨‍👩‍👧‍👦 ${t('testimonials.typeParent')}` : `🎓 ${t('testimonials.typeStudent')}`}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16 animate-fade-up" style={{ animationDelay: '0.8s' }}>
          <Card className="inline-block p-8 bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20">
            <p className="text-2xl font-bold font-display mb-2">
              {t('testimonials.bottomCta')}
            </p>
            <p className="text-muted-foreground mb-4">
              {t('testimonials.bottomCtaDesc')}
            </p>
            <p className="text-sm text-muted-foreground">
              <span className="text-success font-semibold">{t('testimonials.bottomCtaStat')}</span>
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};
