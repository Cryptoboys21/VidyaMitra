import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Globe, TrendingDown } from "lucide-react";

const regions = [
  { country: "India", price: "₹99", currency: "INR", flag: "🇮🇳" },
  { country: "United States", price: "$2", currency: "USD", flag: "🇺🇸" },
  { country: "Nigeria", price: "₦800", currency: "NGN", flag: "🇳🇬" },
  { country: "Philippines", price: "₱120", currency: "PHP", flag: "🇵🇭" },
  { country: "Pakistan", price: "Rs 550", currency: "PKR", flag: "🇵🇰" },
  { country: "Bangladesh", price: "৳250", currency: "BDT", flag: "🇧🇩" }
];

const features = [
  "Upload unlimited textbook indexes",
  "Subject-specific AI tutors (Math, Physics, Chemistry, etc.)",
  "Progressive topic unlocking system",
  "Hint system (never direct answers)",
  "Daily parent dashboard & reports",
  "Practice questions & tests",
  "Multi-language support (10+ languages)",
  "24/7 AI tutor access",
  "Mobile & web access",
  "Cancel anytime"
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
            One Platform.{" "}
            <span className="text-gradient">Global Pricing.</span>
          </h2>
          <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
            Priced fairly based on your country. Same quality AI for everyone.
          </p>
        </div>

        <div className="max-w-6xl mx-auto space-y-16">
          {/* Main Pricing Card */}
          <div className="grid md:grid-cols-3 gap-8 items-start animate-fade-up" style={{ animationDelay: '0.3s' }}>
            {/* Comparison */}
            <Card className="p-8 bg-destructive/5 border-destructive/20">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <TrendingDown className="h-6 w-6 text-destructive" />
                  <h3 className="text-xl font-bold font-display">Traditional Costs</h3>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Private Tutor</p>
                    <p className="text-3xl font-bold text-destructive">₹15,000<span className="text-base">/month</span></p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Byju's Premium</p>
                    <p className="text-3xl font-bold text-destructive">₹1,500<span className="text-base">/month</span></p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">ChatGPT Plus</p>
                    <p className="text-3xl font-bold text-destructive">$20<span className="text-base">/month</span></p>
                  </div>
                </div>
              </div>
            </Card>

            {/* LearnAI Pricing */}
            <Card className="p-8 bg-gradient-to-br from-primary/10 to-secondary/10 border-2 border-primary/20 md:scale-110 shadow-xl">
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <div className="inline-block px-3 py-1 rounded-full bg-success/10 text-success text-xs font-semibold">
                    BEST VALUE
                  </div>
                  <h3 className="text-2xl font-bold font-display">LearnAI</h3>
                </div>
                
                <div className="text-center space-y-2">
                  <p className="text-sm text-muted-foreground">Starting from</p>
                  <div className="flex items-center justify-center gap-2">
                    <p className="text-5xl font-bold text-gradient">₹99</p>
                    <p className="text-muted-foreground">/month</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Billed monthly • Cancel anytime</p>
                </div>

                <Button 
                  size="lg" 
                  className="w-full bg-gradient-to-r from-primary to-secondary hover:scale-105 transition-transform"
                >
                  Start 7-Day Free Trial
                </Button>

                <div className="space-y-2">
                  {features.map((feature, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-success mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-muted-foreground">{feature}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Savings */}
            <Card className="p-8 bg-success/5 border-success/20">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <Check className="h-6 w-6 text-success" />
                  <h3 className="text-xl font-bold font-display">Your Savings</h3>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">vs Private Tutor</p>
                    <p className="text-3xl font-bold text-success">Save 99%</p>
                    <p className="text-xs text-muted-foreground">₹1,78,800/year saved</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">vs Byju's</p>
                    <p className="text-3xl font-bold text-success">Save 93%</p>
                    <p className="text-xs text-muted-foreground">₹16,812/year saved</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Better than ChatGPT</p>
                    <p className="text-3xl font-bold text-success">Teaches ✓</p>
                    <p className="text-xs text-muted-foreground">ChatGPT only answers</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Regional Pricing */}
          <div className="animate-fade-up" style={{ animationDelay: '0.5s' }}>
            <div className="text-center mb-12">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Globe className="h-6 w-6 text-primary" />
                <h3 className="text-2xl font-bold font-display">Fair Pricing by Region</h3>
              </div>
              <p className="text-muted-foreground">Automatically adjusted based on your location</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {regions.map((region, index) => (
                <Card key={index} className="p-6 text-center hover:shadow-lg transition-shadow">
                  <p className="text-4xl mb-2">{region.flag}</p>
                  <p className="text-sm font-semibold mb-2">{region.country}</p>
                  <p className="text-2xl font-bold text-gradient">{region.price}</p>
                  <p className="text-xs text-muted-foreground">/month</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Money Back Guarantee */}
          <div className="text-center animate-fade-up" style={{ animationDelay: '0.7s' }}>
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
