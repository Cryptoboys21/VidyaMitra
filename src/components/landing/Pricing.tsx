import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useCurrency } from "@/contexts/CurrencyContext";
import { translations } from "@/lib/translations";

const pricingTiers = [
  {
    name: "Starter",
    tagline: "Perfect for trying out",
    priceIndia: "₹49",
    priceGlobal: "$1.99",
    questionLimit: "20 questions/day",
    color: "from-muted to-muted/50",
    borderColor: "border-muted",
    features: [
      { text: "2 subjects only", highlight: false },
      { text: "20 questions per day", highlight: true },
      { text: "Text-only support", highlight: false },
      { text: "Progressive topic unlocking", highlight: false },
      { text: "Hint system (no direct answers)", highlight: false },
      { text: "Basic parent dashboard", highlight: false },
      { text: "Mobile & web access", highlight: false }
    ]
  },
  {
    name: "Standard",
    tagline: "Most students choose this",
    priceIndia: "₹99",
    priceGlobal: "$3.99",
    questionLimit: "50 questions/day",
    popular: true,
    color: "from-primary to-secondary",
    borderColor: "border-primary",
    features: [
      { text: "Unlimited subjects", highlight: true },
      { text: "50 questions per day (2.5x more)", highlight: true },
      { text: "Text + Voice support", highlight: true },
      { text: "Progressive topic unlocking", highlight: false },
      { text: "Hint system (no direct answers)", highlight: false },
      { text: "Daily parent dashboard & reports", highlight: false },
      { text: "Practice tests & assessments", highlight: false },
      { text: "Multi-language support (10+)", highlight: false },
      { text: "Mobile & web access", highlight: false },
      { text: "Priority support", highlight: false }
    ]
  },
  {
    name: "Premium",
    tagline: "For serious exam prep",
    priceIndia: "₹199",
    priceGlobal: "$7.99",
    questionLimit: "100 questions/day",
    color: "from-success to-primary",
    borderColor: "border-success",
    features: [
      { text: "Unlimited subjects", highlight: false },
      { text: "100 questions/day + Exam mode unlimited", highlight: true },
      { text: "Text + Voice + Video support", highlight: true },
      { text: "Progressive topic unlocking", highlight: false },
      { text: "Hint system (no direct answers)", highlight: false },
      { text: "Daily parent dashboard & reports", highlight: false },
      { text: "Weekly 1-on-1 tutor calls", highlight: true },
      { text: "Custom practice tests", highlight: true },
      { text: "Multi-language support (10+)", highlight: false },
      { text: "Mobile & web access", highlight: false },
      { text: "24/7 priority support", highlight: false }
    ]
  }
];

const regions = [
  { country: "India", priceStarter: "₹49", priceStandard: "₹99", pricePremium: "₹199", flag: "🇮🇳" },
  { country: "United States", priceStarter: "$1.99", priceStandard: "$3.99", pricePremium: "$7.99", flag: "🇺🇸" },
  { country: "Nigeria", priceStarter: "₦800", priceStandard: "₦1,600", pricePremium: "₦3,200", flag: "🇳🇬" },
  { country: "Philippines", priceStarter: "₱100", priceStandard: "₱200", pricePremium: "₱400", flag: "🇵🇭" },
  { country: "Pakistan", priceStarter: "Rs 450", priceStandard: "Rs 900", pricePremium: "Rs 1,800", flag: "🇵🇰" },
  { country: "Bangladesh", priceStarter: "৳200", priceStandard: "৳400", pricePremium: "৳800", flag: "🇧🇩" }
];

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
  // Fallback to English if pricing keys don't exist
  const pricingData = (translations[langCode as keyof typeof translations] as any).pricing || translations.en.pricing;
  const pricingTiers = pricingData.tiers;
  
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display">
              {t('pricing.badge')}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            {t('pricing.header.title')}{" "}
            <span className="text-gradient">{t('pricing.header.titleHighlight')}</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            {t('pricing.header.subtitle')}
          </p>
        </div>

        <div className="max-w-7xl mx-auto space-y-16">
          {/* 3-Tier Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-8 items-stretch animate-fade-up" style={{ animationDelay: '0.3s' }}>
            {pricingTiers.map((tier: any, index: number) => (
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
                    {tier.popularBadge || 'MOST POPULAR'}
                  </div>
                )}
                
                <div className="space-y-6">
                  {/* Header */}
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold font-display">{tier.name}</h3>
                    <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                  </div>
                  
                  {/* Pricing */}
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <p className={`text-5xl font-bold ${tier.popular ? 'text-gradient' : 'text-foreground'}`}>
                        {convertPrice(basePrices[index])}
                      </p>
                      <p className="text-muted-foreground">{t('pricing.perMonth')}</p>
                    </div>
                    {currencyCode !== 'INR' && (
                      <p className="text-xs text-muted-foreground">
                        ₹{basePrices[index]} INR • {t('pricing.cancelAnytime')}
                      </p>
                    )}
                    {currencyCode === 'INR' && (
                      <p className="text-xs text-muted-foreground">
                        {t('pricing.cancelAnytime')}
                      </p>
                    )}
                    <div className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      tier.popular
                        ? 'bg-primary/20 text-primary' 
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {tier.questionLimit}
                    </div>
                  </div>

                  {/* CTA Button */}
                  <Button 
                    size="lg" 
                    className={`w-full ${
                      tier.popular 
                        ? 'bg-gradient-to-r from-primary to-secondary hover:scale-105' 
                        : 'bg-primary hover:bg-primary/90'
                    } transition-all`}
                    onClick={() => navigate('/auth')}
                  >
                    {tier.popular ? t('pricing.buttons.startTrial') : t('pricing.buttons.getStarted')}
                  </Button>

                  {/* Features */}
                  <div className="space-y-3 pt-4">
                    {tier.features.map((feature: any, idx: number) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Check className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                          feature.highlight ? 'text-success' : 'text-muted-foreground'
                        }`} />
                        <p className={`text-sm ${
                          feature.highlight ? 'font-semibold text-foreground' : 'text-muted-foreground'
                        }`}>
                          {feature.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Question Limit Comparison */}
          <div className="animate-fade-up" style={{ animationDelay: '0.5s' }}>
            <Card className="p-8 bg-gradient-to-r from-muted/50 to-muted/30 border-muted">
              <div className="text-center space-y-6">
                <h3 className="text-2xl font-bold font-display">{t('pricing.comparison.title')}</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <p className="text-4xl font-bold">{t('pricing.comparison.starter.count')}</p>
                    <p className="text-sm text-muted-foreground">{t('pricing.comparison.starter.description')}</p>
                    <p className="text-xs text-muted-foreground">{t('pricing.comparison.starter.time')}</p>
                  </div>
                  <div className="space-y-2 md:scale-110">
                    <div className="inline-block px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-2">
                      {t('pricing.comparison.standard.badge')}
                    </div>
                    <p className="text-4xl font-bold text-gradient">{t('pricing.comparison.standard.count')}</p>
                    <p className="text-sm text-muted-foreground">{t('pricing.comparison.standard.description')}</p>
                    <p className="text-xs text-muted-foreground">{t('pricing.comparison.standard.time')}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-4xl font-bold">{t('pricing.comparison.premium.count')}</p>
                    <p className="text-sm text-muted-foreground">{t('pricing.comparison.premium.description')}</p>
                    <p className="text-xs text-muted-foreground">{t('pricing.comparison.premium.time')}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
                  {t('pricing.comparison.upgradeNote')}
                </p>
              </div>
            </Card>
          </div>

          {/* Money Back Guarantee */}
          <div className="text-center animate-fade-up" style={{ animationDelay: '0.7s' }}>
            <Card className="inline-block p-8 bg-gradient-to-r from-success/10 to-primary/10 border-2 border-success/20">
              <div className="space-y-4">
                <p className="text-3xl font-bold font-display">{t('pricing.guarantee.title')}</p>
                <p className="text-lg text-muted-foreground max-w-2xl">
                  {t('pricing.guarantee.description')}
                </p>
                <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
                  {(pricingData.guarantee.features as string[]).map((feature: string, idx: number) => (
                    <span key={idx}>{feature}</span>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
