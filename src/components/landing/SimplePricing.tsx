import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";

// This is a simplified version that works with current translation system
// Can be expanded once full translation data structure is finalized

export const SimplePricing = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { convertPrice } = useCurrency();
  
  const pricingTiers = [
    {
      name: "Starter",
      priceINR: 49,
      questionLimit: "20 questions/day",
    },
    {
      name: "Standard",
      priceINR: 99,
      questionLimit: "50 questions/day",
      popular: true,
    },
    {
      name: "Premium",
      priceINR: 199,
      questionLimit: "100 questions/day",
    },
  ];
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display">
              💰 {t('pricing.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('pricing.title')}{" "}
            <span className="text-gradient">{t('pricing.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('pricing.subtitle')}
          </p>
        </div>

        <div className="max-w-7xl mx-auto space-y-16">
          <div className="grid md:grid-cols-3 gap-8 items-stretch">
            {pricingTiers.map((tier) => (
              <Card 
                key={tier.name}
                className={`p-8 relative overflow-hidden ${
                  tier.popular 
                    ? 'bg-gradient-to-br from-primary/10 to-secondary/10 border-2 border-primary shadow-xl md:scale-105' 
                    : 'bg-card/80 backdrop-blur border-muted/50'
                }`}
              >
                {tier.popular && (
                  <div className="absolute -right-12 top-6 rotate-45 bg-success text-success-foreground px-12 py-1 text-xs font-bold">
                    MOST POPULAR
                  </div>
                )}
                
                <div className="space-y-6">
                  <h3 className="text-2xl font-bold font-display">{tier.name}</h3>
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <p className={`text-5xl font-bold ${tier.popular ? 'text-gradient' : 'text-foreground'}`}>
                        {convertPrice(tier.priceINR)}
                      </p>
                      <p className="text-muted-foreground">/month</p>
                    </div>
                    <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-primary/20 text-primary">
                      {tier.questionLimit}
                    </div>
                  </div>

                  <Button 
                    size="lg" 
                    className="w-full"
                    onClick={() => navigate('/auth')}
                  >
                    Get Started
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <Card className="inline-block p-8 bg-gradient-to-r from-success/10 to-primary/10 border-2 border-success/20">
              <div className="space-y-4">
                <p className="text-3xl font-bold font-display">{t('pricing.guarantee.title')}</p>
                <p className="text-lg text-muted-foreground max-w-2xl">
                  {t('pricing.guarantee.description')}
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
