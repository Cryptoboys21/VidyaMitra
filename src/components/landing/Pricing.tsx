import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Globe, TrendingDown } from "lucide-react";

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

export const Pricing = () => {
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-20 space-y-6">
          <div className="inline-block animate-fade-in">
            <span className="px-4 py-2 rounded-full bg-success/10 text-success text-sm font-semibold font-display">
              💰 Fair Pricing for Every Country
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
            Choose Your{" "}
            <span className="text-gradient">Learning Plan</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            Start with Starter, upgrade to Standard when ready. All plans include our unique teaching method.
          </p>
        </div>

        <div className="max-w-7xl mx-auto space-y-16">
          {/* 3-Tier Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-8 items-stretch animate-fade-up" style={{ animationDelay: '0.3s' }}>
            {pricingTiers.map((tier, index) => (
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
                  {/* Header */}
                  <div className="space-y-2">
                    <h3 className="text-2xl font-bold font-display">{tier.name}</h3>
                    <p className="text-sm text-muted-foreground">{tier.tagline}</p>
                  </div>
                  
                  {/* Pricing */}
                  <div className="space-y-2">
                    <div className="flex items-baseline gap-2">
                      <p className={`text-5xl font-bold ${tier.popular ? 'text-gradient' : 'text-foreground'}`}>
                        {tier.priceIndia}
                      </p>
                      <p className="text-muted-foreground">/month</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {tier.priceGlobal} for global pricing • Cancel anytime
                    </p>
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
                  >
                    {tier.popular ? 'Start Free Trial' : 'Get Started'}
                  </Button>

                  {/* Features */}
                  <div className="space-y-3 pt-4">
                    {tier.features.map((feature, idx) => (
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
                <h3 className="text-2xl font-bold font-display">Why Question Limits Matter</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <p className="text-4xl font-bold">20</p>
                    <p className="text-sm text-muted-foreground">Perfect for 1-2 subjects</p>
                    <p className="text-xs text-muted-foreground">~30-45 mins daily study</p>
                  </div>
                  <div className="space-y-2 md:scale-110">
                    <div className="inline-block px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-2">
                      RECOMMENDED
                    </div>
                    <p className="text-4xl font-bold text-gradient">50</p>
                    <p className="text-sm text-muted-foreground">Full curriculum coverage</p>
                    <p className="text-xs text-muted-foreground">~1-1.5 hours daily study</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-4xl font-bold">100+</p>
                    <p className="text-sm text-muted-foreground">Intensive exam preparation</p>
                    <p className="text-xs text-muted-foreground">~2-3 hours daily study</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
                  💡 Hit your limit? You can upgrade instantly anytime. Downgrades take effect next billing cycle.
                </p>
              </div>
            </Card>
          </div>

          {/* Regional Pricing */}
          <div className="animate-fade-up" style={{ animationDelay: '0.7s' }}>
            <div className="text-center mb-12">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Globe className="h-6 w-6 text-primary" />
                <h3 className="text-2xl font-bold font-display">Fair Pricing by Region</h3>
              </div>
              <p className="text-muted-foreground">All plans adjusted based on your location. Standard plan shown.</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {regions.map((region, index) => (
                <Card key={index} className="p-6 text-center hover:shadow-lg transition-shadow">
                  <p className="text-4xl mb-3">{region.flag}</p>
                  <p className="text-sm font-semibold mb-3">{region.country}</p>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Starter</p>
                    <p className="text-sm font-bold">{region.priceStarter}</p>
                    <p className="text-xs text-muted-foreground">Standard</p>
                    <p className="text-2xl font-bold text-gradient">{region.priceStandard}</p>
                    <p className="text-xs text-muted-foreground">Premium</p>
                    <p className="text-sm font-bold">{region.pricePremium}</p>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">/month</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Money Back Guarantee */}
          <div className="text-center animate-fade-up" style={{ animationDelay: '0.9s' }}>
            <Card className="inline-block p-8 bg-gradient-to-r from-success/10 to-primary/10 border-2 border-success/20">
              <div className="space-y-4">
                <p className="text-3xl font-bold font-display">60-Day Money-Back Guarantee</p>
                <p className="text-lg text-muted-foreground max-w-2xl">
                  If your child doesn't show improvement in 60 days, we'll refund 100%. No questions asked.
                </p>
                <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
                  <span>✓ No credit card for trial</span>
                  <span>✓ Cancel anytime</span>
                  <span>✓ No hidden fees</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
