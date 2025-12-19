import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";
import { translations } from "@/lib/translations";

// Price tiers in INR (base currency)
const basePrices = [49, 99, 199];

export const Pricing = () => {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();
  const { convertPrice, currencyCode } = useCurrency();
  
  const languageMap: Record<string, string> = {
    'English': 'en', 'Hindi': 'hi', 'Marathi': 'mr', 'Tamil': 'ta', 'Telugu': 'te', 'Bengali': 'bn',
    'Gujarati': 'gu', 'Kannada': 'kn', 'Malayalam': 'ml', 'Punjabi': 'pa', 'Spanish': 'es',
    'French': 'fr', 'German': 'de', 'Chinese': 'zh', 'Arabic': 'ar',
  };

  const langCode = languageMap[currentLanguage] || 'en';
  const pricingData = (translations[langCode as keyof typeof translations] as any).pricing || translations.en.pricing;
  const pricingTiers = pricingData.tiers;
  
  return (
    <section className="py-24 relative">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 text-success text-sm font-medium">
            💰 {t('pricing.badge')}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            {t('pricing.header.title')}{" "}
            <span className="text-primary">{t('pricing.header.titleHighlight')}</span>
          </h2>
          <p className="text-muted-foreground">
            {t('pricing.header.subtitle')}
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {pricingTiers.map((tier: any, index: number) => (
            <Card 
              key={tier.name}
              variant={tier.popular ? "default" : "outline"}
              className={`p-6 relative ${
                tier.popular 
                  ? 'border-primary shadow-lg ring-1 ring-primary/20' 
                  : 'bg-card/50'
              }`}
            >
              {tier.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="px-3 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium">
                    Most Popular
                  </span>
                </div>
              )}
              
              <div className="space-y-6 pt-2">
                {/* Plan Name */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{tier.name}</h3>
                  <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                </div>
                
                {/* Price */}
                <div className="space-y-1">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-foreground">
                      {convertPrice(basePrices[index])}
                    </span>
                    <span className="text-muted-foreground text-sm">/mo</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {tier.questionLimit}
                  </p>
                </div>

                {/* CTA Button */}
                <Button 
                  variant={tier.popular ? "default" : "outline"}
                  className="w-full"
                  onClick={() => navigate('/auth')}
                >
                  {tier.popular ? 'Start Free Trial' : 'Get Started'}
                </Button>

                {/* Features */}
                <div className="space-y-3 pt-4 border-t border-border">
                  {tier.features.slice(0, 6).map((feature: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-2">
                      <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                        feature.highlight ? 'text-primary' : 'text-muted-foreground'
                      }`} />
                      <span className={`text-sm ${
                        feature.highlight ? 'text-foreground' : 'text-muted-foreground'
                      }`}>
                        {feature.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Guarantee */}
        <div className="text-center">
          <Card variant="subtle" className="inline-block p-6 max-w-xl">
            <div className="flex items-center justify-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                <Check className="h-5 w-5 text-success" />
              </div>
              <h3 className="text-lg font-semibold">{t('pricing.guarantee.title')}</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              {t('pricing.guarantee.description')}
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
};
